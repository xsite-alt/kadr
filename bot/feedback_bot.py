#!/usr/bin/env python3
"""Single-process Telegram bridge for feedback tickets. Python 3.10+."""
import json
import logging
import os
import re
import sqlite3
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timezone

LOG = logging.getLogger("feedback")
STATES = {"open": "Открыта", "planned": "Займусь этим", "fixed": "Исправлено", "closed": "Закрыта",
          "interesting": "Интересно", "accepted": "Будет добавлено", "need_details": "Нужны подробности"}

SITE_URL = "https://xsite-alt.github.io/kadr/"


def button(text, action):
    return {"text": text, "callback_data": action}


def keyboard(*rows):
    return {"inline_keyboard": rows}


def ticket_buttons(ticket, admin=False, kind=None):
    rows = [[button("✍️ Ответить", "reply:" + ticket)]]
    if admin:
        rows.append([button("◉ Займусь этим", "planned:" + ticket), button("✓ Исправлено", "fixed:" + ticket)])
        if kind == "idea":
            rows.append([button("Интересно", "interesting:" + ticket), button("Будет добавлено", "accepted:" + ticket)])
        rows.append([button("Нужны подробности", "need_details:" + ticket)])
        rows.append([button("Закрыть", "closed:" + ticket), button("Открыть снова", "open:" + ticket)])
    if not admin:
        rows.append([{"text": "Открыть переписку на сайте ↗", "url": SITE_URL + "#feedback-" + ticket}])
    rows.append([button("‹ Меню", "menu")])
    return keyboard(*rows)


class RemoteError(Exception):
    def __init__(self, service, status, detail):
        self.service, self.status, self.detail = service, status, detail
        super().__init__(f"{service}: HTTP {status}")


def request(service, url, payload=None, headers=None, timeout=15):
    body = None if payload is None else json.dumps(payload).encode()
    headers = {"Content-Type": "application/json", **(headers or {})}
    try:
        with urllib.request.urlopen(urllib.request.Request(url, body, headers), timeout=timeout) as response:
            raw = response.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as error:
        try:
            data = json.loads(error.read())
            detail = data.get("description", data.get("message", ""))
        except (ValueError, AttributeError):
            detail = ""
        raise RemoteError(service, error.code, detail) from None


class Bridge:
    def __init__(self, token, supabase, key, admin, state):
        self.telegram_url = f"https://api.telegram.org/bot{token}/"
        self.rest = supabase.rstrip("/") + "/rest/v1/"
        self.headers = {"apikey": key}
        if key.count(".") == 2:
            self.headers["Authorization"] = "Bearer " + key
        self.admin = admin
        self.state = state
        self.namespace = uuid.uuid5(uuid.NAMESPACE_URL, supabase + ":" + token.split(":")[0])
        with state:
            state.execute("create table if not exists cursor_state (key text primary key, value integer not null)")
            state.execute("""create table if not exists replies (
                chat integer, message integer, ticket text not null, primary key(chat,message))""")
            state.execute("""create table if not exists feedback_drafts (
                chat integer primary key, action text not null, ticket text, expires integer not null)""")

            state.execute("""create table if not exists feedback_screens (
                chat integer primary key, message integer not null)""")

    def tg(self, method, **params):
        result = request("Telegram", self.telegram_url + method, params, timeout=35)
        if not result.get("ok"):
            raise RemoteError("Telegram", result.get("error_code", 502), result.get("description", ""))
        return result["result"]

    def rpc(self, name, **params):
        return request("Supabase", self.rest + "rpc/" + name, params, self.headers)

    def key_for(self, update_id):
        return str(uuid.uuid5(self.namespace, str(update_id)))

    def send(self, chat, text, ticket=None, keyboard=None):
        params = {"chat_id": chat, "text": text}
        if keyboard:
            params["reply_markup"] = keyboard
        message = self.tg("sendMessage", **params)
        message_id = message["message_id"]
        if ticket:
            with self.state:
                self.state.execute("insert or replace into replies values (?,?,?)", (chat, message_id, ticket))
        return message_id

    def screen(self, chat, text, *, menu_buttons, ticket=None, fresh=False):
        previous = self.state.execute("select message from feedback_screens where chat=?", (chat,)).fetchone()
        previous_id = previous[0] if previous else None
        current_id = previous_id
        if previous_id is not None and not fresh:
            try:
                self.tg("editMessageText", chat_id=chat, message_id=previous_id, text=text, reply_markup=menu_buttons)
            except RemoteError as error:
                if error.status != 400:
                    raise
                if "message is not modified" not in error.detail.lower():
                    current_id = None
        else:
            current_id = None
        if current_id is None:
            current_id = self.send(chat, text, keyboard=menu_buttons)
        with self.state:
            self.state.execute("insert or replace into feedback_screens values (?,?)", (chat, current_id))
            if previous_id is not None:
                self.state.execute("delete from replies where chat=? and message=?", (chat, previous_id))
            if ticket is not None:
                self.state.execute("insert or replace into replies values (?,?,?)", (chat, current_id, ticket))
        if previous_id is not None and current_id != previous_id:
            self.retire_screen(chat, previous_id)

    def retire_screen(self, chat, message_id):
        try:
            self.tg("deleteMessage", chat_id=chat, message_id=message_id)
            return
        except RemoteError as error:
            if error.status not in (400, 403):
                return
        except (urllib.error.URLError, TimeoutError, OSError):
            return
        # An older message may no longer be deletable. Remove its obsolete controls if possible.
        try:
            self.tg("editMessageReplyMarkup", chat_id=chat, message_id=message_id,
                    reply_markup={"inline_keyboard": []})
        except (RemoteError, urllib.error.URLError, TimeoutError, OSError):
            pass

    def outbox(self):
        if not self.admin:
            return
        now = datetime.now(timezone.utc).isoformat()
        filters = {
            "select": "id,ticket_id,receiver,message,chat_id",
            "delivered_at": "is.null", "next_attempt": "lte." + now,
            "order": "id.asc", "limit": "20",
        }
        if not self.state.execute("select 1 from cursor_state where key='admin_ready' and value=?", (self.admin,)).fetchone():
            filters["receiver"] = "eq.user"
        query = urllib.parse.urlencode(filters)
        rows = request("Supabase", self.rest + "feedback_telegram_outbox?" + query, headers=self.headers)
        for row in rows:
            ticket = row["ticket_id"]
            admin = row["receiver"] == "admin"
            chat = self.admin if admin else row["chat_id"]
            content = row["message"]
            head, sep, message = content.partition("\n")
            if admin and sep and head.startswith(("Ошибка · ", "Идея · ")):
                title = ("🔴 " if head.startswith("Ошибка") else "💡 ") + head
                content = f"{title}\n\n{message}"
            else:
                title = "🎟 Новое сообщение" if admin else "🎬 Ответ команды сайта"
                content = f"{title}\n\n{content}"
            try:
                kind = "idea" if head.startswith("Идея · ") else None
                self.send(chat, content, ticket, ticket_buttons(ticket, admin, kind))
            except RemoteError as error:
                if error.service != "Telegram":
                    raise
                self.rpc("feedback_bot_ack", p_id=row["id"], p_ok=False, p_permanent=error.status in (400, 403))
            else:
                self.rpc("feedback_bot_ack", p_id=row["id"], p_ok=True, p_permanent=False)

    def reply(self, chat, ticket, update_id, message=None, status=None):
        self.rpc("feedback_bot_reply", p_chat=chat, p_admin=chat == self.admin, p_ticket=ticket,
                 p_id=self.key_for(update_id), p_message=message, p_status=status)

    def clear_draft(self, chat):
        with self.state:
            self.state.execute("delete from feedback_drafts where chat=?", (chat,))

    def menu(self, chat, *, fresh=False):
        self.clear_draft(chat)
        entries = [
            [button("🔴 Сообщить об ошибке", "bug"), button("💡 Предложить идею", "idea")],
            [button("🎟 Мои заявки", "mine" if chat == self.admin else "tickets")],
        ]
        if chat == self.admin:
            entries.append([button("📥 Входящие заявки", "tickets")])
        entries.append([{"text": "↗ Открыть сайт", "url": SITE_URL}])
        self.screen(chat, "🎬 Поиск кадров · Связь\n\nВыберите, что хотите сделать.", menu_buttons=keyboard(*entries), fresh=fresh)

    def begin_draft(self, chat, action, ticket=None):
        with self.state:
            self.state.execute("insert or replace into feedback_drafts values (?,?,?,?)",
                               (chat, action, ticket, int(time.time()) + 1800))
        titles = {"bug": "🔴 Сообщить об ошибке", "idea": "💡 Предложить идею", "reply": "✍️ Ответить в заявке"}
        help_text = {"bug": "Одним сообщением опишите, что вы делали, что ожидали и что произошло.",
                     "idea": "Одним сообщением расскажите, что добавить или изменить и зачем.",
                     "reply": "Напишите ответ одним сообщением."}
        self.screen(chat, f"{titles[action]}\n\n{help_text[action]}",
                    menu_buttons=keyboard([button("Отмена", "menu")]))

    def create_ticket(self, chat, message, update_id, kind, text):
        who = message["from"]
        nickname = ("@" + who["username"]) if who.get("username") else who.get("first_name", "Telegram")
        ticket = self.key_for(update_id)
        self.rpc("feedback_bot_create", p_chat=chat, p_id=ticket, p_kind=kind,
                 p_message=self.valid_message(text), p_nickname=nickname)
        self.screen(chat, "✓ Заявка отправлена\n\nЗдесь придёт ответ команды сайта.",
                    ticket=ticket, menu_buttons=ticket_buttons(ticket, chat == self.admin))

    def tickets(self, chat, inbox=False):
        self.clear_draft(chat)
        tickets = self.rpc("feedback_bot_list", p_chat=chat, p_admin=inbox and chat == self.admin)
        heading = "📥 Входящие заявки" if inbox and chat == self.admin else "🎟 Мои заявки"
        lines, rows = [heading], []
        for index, item in enumerate(tickets, 1):
            title = "Ошибка" if item.get("kind") == "bug" else "Идея"
            snippet = " ".join(item["message"].split())
            if len(snippet) > 100:
                snippet = snippet[:97] + "…"
            lines.append(f"{index}. {title} · {STATES.get(item['status'], STATES['open'])}\n{snippet}")
            rows.append([button(f"{index} · {title} · Открыть", "view:" + item["id"])])
        if not tickets:
            lines.append("Заявок пока нет.")
        rows.append([button("‹ Меню", "menu"), {"text": "Чат на сайте ↗", "url": SITE_URL}])
        self.screen(chat, "\n\n".join(lines), menu_buttons=keyboard(*rows))

    def callback(self, callback, update_id):
        info = callback.get("message", {}).get("chat", {})
        chat = info.get("id")
        if info.get("type") != "private" or chat != callback.get("from", {}).get("id"):
            return
        action, _, raw_ticket = callback.get("data", "").partition(":")
        error_text = None
        try:
            if not self.admin:
                error_text = "Бот ещё настраивается."
            elif action == "menu":
                self.menu(chat)
            elif action in ("mine", "tickets"):
                self.tickets(chat, inbox=action == "tickets")
            elif action in ("bug", "idea"):
                self.begin_draft(chat, action)
            elif action == "view":
                ticket = str(uuid.UUID(raw_ticket))
                items = self.rpc("feedback_bot_list", p_chat=chat, p_admin=chat == self.admin)
                item = next((row for row in items if row["id"] == ticket), None)
                if item:
                    title = "🔴 Ошибка" if item.get("kind") == "bug" else "💡 Идея"
                    state = STATES.get(item["status"], STATES["open"])
                    self.screen(chat, f"{title} · {state}\n\n{item['message']}",
                                ticket=ticket, menu_buttons=ticket_buttons(ticket, chat == self.admin, item.get("kind")))
                else:
                    error_text = "Заявки больше нет в списке недавних."
            elif action == "reply":
                self.begin_draft(chat, action, str(uuid.UUID(raw_ticket)))
            elif action in STATES and chat == self.admin:
                self.reply(chat, str(uuid.UUID(raw_ticket)), update_id, status=action)
                error_text = STATES[action]
        except ValueError:
            error_text = "Заявка недоступна."
        except RemoteError as error:
            if error.service != "Supabase" or error.status not in (400, 403, 404):
                raise
            error_text = "Не удалось выполнить действие."
        try:
            self.tg("answerCallbackQuery", callback_query_id=callback["id"], **({"text": error_text} if error_text else {}))
        except RemoteError as error:
            if error.status != 400:
                raise

    def handle(self, update):
        update_id = update["update_id"]
        callback = update.get("callback_query")
        if callback:
            self.callback(callback, update_id)
            return
        message = update.get("message") or {}
        info = message.get("chat", {})
        if info.get("type") != "private" or message.get("from", {}).get("id") != info.get("id"):
            return
        chat, text = info["id"], message.get("text", "").strip()
        command, _, args = text.partition(" ")
        command, args = command.lower().split("@")[0], args.strip()
        if command == "/id":
            self.send(chat, f"Ваш Telegram ID: {chat}")
            return
        if not self.admin:
            self.send(chat, "Бот настраивается. Команда /id покажет ваш Telegram ID.")
            return
        if command == "/start":
            if chat == self.admin:
                with self.state:
                    self.state.execute("insert or replace into cursor_state values ('admin_ready',?)", (self.admin,))
            if args:
                try:
                    code = str(uuid.UUID(args))
                except ValueError:
                    self.send(chat, "Ссылка для привязки недействительна.")
                    return
                linked = self.rpc("feedback_bot_link", p_chat=chat, p_code=code)
                self.send(chat, "Аккаунт связан с сайтом. Откройте «Мои заявки»." if linked else
                          "Привязка недоступна. Получите новую ссылку на сайте или проверьте, какой аккаунт уже привязан.")
            self.menu(chat, fresh=True)
            return
        if command in ("/menu", "/cancel"):
            self.menu(chat)
            return
        if command in ("/bug", "/idea"):
            if args:
                self.create_ticket(chat, message, update_id, command[1:], args)
                self.clear_draft(chat)
            else:
                self.begin_draft(chat, command[1:])
            return
        if command == "/tickets":
            self.tickets(chat, inbox=chat == self.admin)
            return
        if command in ("/reply", "/status"):
            ticket, _, value = args.partition(" ")
            ticket = str(uuid.UUID(ticket))
            if command == "/status":
                if chat != self.admin or value not in STATES:
                    raise ValueError("Недоступный статус.")
                self.reply(chat, ticket, update_id, status=value)
            else:
                self.reply(chat, ticket, update_id, self.valid_message(value))
            self.screen(chat, "✓ Сохранено в заявке.", ticket=ticket, menu_buttons=ticket_buttons(ticket, chat == self.admin))
            return
        if message.get("reply_to_message") and text and not text.startswith("/"):
            row = self.state.execute("select ticket from replies where chat=? and message=?",
                                     (chat, message["reply_to_message"]["message_id"])).fetchone()
            if row:
                self.reply(chat, row[0], update_id, self.valid_message(text))
                self.clear_draft(chat)
                self.screen(chat, "✓ Ответ отправлен.", ticket=row[0], menu_buttons=ticket_buttons(row[0], chat == self.admin))
                return
        draft = self.state.execute("select action,ticket,expires from feedback_drafts where chat=?", (chat,)).fetchone()
        if draft and not text.startswith("/"):
            action, ticket, expires = draft
            if expires < time.time():
                self.menu(chat)
                return
            if not text:
                self.screen(chat, "Отправьте описание текстом. Скриншот можно приложить в форме на сайте.",
                            menu_buttons=keyboard([button("Отмена", "menu")]))
                return
            if action == "reply":
                try:
                    self.reply(chat, ticket, update_id, self.valid_message(text))
                except RemoteError as error:
                    if error.service == "Supabase" and error.status in (400, 403, 404):
                        self.clear_draft(chat)
                    raise
                self.screen(chat, "✓ Ответ отправлен.", ticket=ticket, menu_buttons=ticket_buttons(ticket, chat == self.admin))
            else:
                self.create_ticket(chat, message, update_id, action, text)
            self.clear_draft(chat)
            return
        self.menu(chat)

    @staticmethod
    def valid_message(value):
        if not value.strip() or len(value.strip()) > 3000:
            raise ValueError("Сообщение должно содержать от 1 до 3000 символов.")
        return value.strip()

    def run(self):
        row = self.state.execute("select value from cursor_state where key='update'").fetchone()
        offset = row[0] if row else 0
        while True:
            try:
                self.outbox()
                updates = self.tg("getUpdates", offset=offset, timeout=15, limit=30,
                                  allowed_updates=["message", "callback_query"])
                for update in updates:
                    chat = update.get("message", {}).get("chat", {}).get("id")
                    try:
                        self.handle(update)
                    except ValueError:
                        if chat:
                            self.send(chat, "Проверьте команду и длину текста. Допустимо до 3000 символов. Меню — /start.")
                    except RemoteError as error:
                        if error.service != "Supabase" or error.status not in (400, 403, 404):
                            raise
                        if chat:
                            self.send(chat, "Заявка недоступна, закрыта или сообщение не прошло проверку.")
                    offset = update["update_id"] + 1
                    with self.state:
                        self.state.execute("insert or replace into cursor_state values ('update',?)", (offset,))
            except (RemoteError, urllib.error.URLError, TimeoutError, OSError) as error:
                LOG.warning("Connection retry (%s)", type(error).__name__)
                time.sleep(5)


def main():
    os.umask(0o077)
    logging.basicConfig(level=logging.INFO)
    try:
        token = os.environ["TELEGRAM_BOT_TOKEN"].strip()
        url = os.environ["SUPABASE_URL"].strip()
        key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
        admin = int(os.environ["TELEGRAM_ADMIN_ID"])
    except (KeyError, ValueError):
        raise SystemExit("Set TELEGRAM_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and TELEGRAM_ADMIN_ID.") from None
    if not re.fullmatch(r"\d+:[A-Za-z0-9_-]+", token) or not url.startswith("https://") or not key or admin < 0:
        raise SystemExit("Invalid bot configuration.")
    with sqlite3.connect(os.environ.get("FEEDBACK_BOT_DB", "feedback-bot.sqlite3")) as state:
        Bridge(token, url, key, admin, state).run()


if __name__ == "__main__":
    main()
