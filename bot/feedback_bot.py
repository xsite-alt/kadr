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
STATES = {"open": "Открыта", "planned": "Займусь этим", "fixed": "Исправлено", "closed": "Закрыта"}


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
            detail = json.loads(error.read()).get("message", "")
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
        if ticket:
            with self.state:
                self.state.execute("insert or replace into replies values (?,?,?)", (chat, message["message_id"], ticket))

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
            keyboard = None
            if admin:
                keyboard = {"inline_keyboard": [[
                    {"text": STATES[state], "callback_data": state + ":" + ticket}
                    for state in ("planned", "fixed")
                ]]}
            try:
                self.send(chat, f"{row['message']}\n\nЗаявка {ticket}\nОтветьте на это сообщение.", ticket, keyboard)
            except RemoteError as error:
                if error.service != "Telegram":
                    raise
                self.rpc("feedback_bot_ack", p_id=row["id"], p_ok=False, p_permanent=error.status in (400, 403))
            else:
                self.rpc("feedback_bot_ack", p_id=row["id"], p_ok=True, p_permanent=False)

    def reply(self, chat, ticket, update_id, message=None, status=None):
        self.rpc("feedback_bot_reply", p_chat=chat, p_admin=chat == self.admin, p_ticket=ticket,
                 p_id=self.key_for(update_id), p_message=message, p_status=status)

    def handle(self, update):
        update_id = update["update_id"]
        callback = update.get("callback_query")
        if callback:
            chat = callback.get("message", {}).get("chat", {})
            if chat.get("type") == "private" and chat.get("id") == self.admin and callback.get("from", {}).get("id") == self.admin:
                action, _, ticket = callback.get("data", "").partition(":")
                if action in ("planned", "fixed"):
                    self.reply(self.admin, str(uuid.UUID(ticket)), update_id, status=action)
                    try:
                        self.tg("answerCallbackQuery", callback_query_id=callback["id"], text=STATES[action])
                    except RemoteError as error:
                        if error.status != 400:
                            raise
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
            self.send(chat, "/bug описание — сообщить об ошибке\n/idea описание — предложить идею\n"
                      "/tickets — список заявок\n/reply ID текст — ответить в заявке\n"
                      "Можно также ответить на сообщение от бота." +
                      ("\n/status ID planned|fixed|open|closed — изменить статус" if chat == self.admin else ""))
            return
        if command in ("/bug", "/idea") and args:
            who = message["from"]
            nickname = ("@" + who["username"]) if who.get("username") else who.get("first_name", "Telegram")
            ticket = self.key_for(update_id)
            self.rpc("feedback_bot_create", p_chat=chat, p_id=ticket, p_kind=command[1:],
                     p_message=self.valid_message(args), p_nickname=nickname)
            self.send(chat, f"Заявка отправлена.\n{ticket}\nМожете дополнить её ответом на это сообщение.", ticket)
            return
        if command == "/tickets":
            tickets = self.rpc("feedback_bot_list", p_chat=chat, p_admin=chat == self.admin)
            if not tickets:
                self.send(chat, "Заявок пока нет. Используйте /bug или /idea.")
                return
            for item in tickets:
                ticket = item["id"]
                self.send(chat, f"{STATES[item['status']]} · {item['message']}\n{ticket}", ticket)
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
            self.send(chat, "Сохранено в заявке.", ticket)
            return
        if message.get("reply_to_message") and text and not text.startswith("/"):
            row = self.state.execute("select ticket from replies where chat=? and message=?",
                                     (chat, message["reply_to_message"]["message_id"])).fetchone()
            if row:
                self.reply(chat, row[0], update_id, self.valid_message(text))
                self.send(chat, "Сохранено в заявке.", row[0])
                return
        self.send(chat, "Отправьте /bug описание или /idea описание. Для продолжения переписки — /tickets.")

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
                            self.send(chat, "Проверьте команду, ID заявки и длину текста. Подсказки — /start.")
                    except RemoteError as error:
                        if error.service != "Supabase" or error.status not in (400, 403):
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
