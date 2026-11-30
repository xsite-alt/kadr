# «Поиск кадров · Связь»

Публичная ссылка — [@kadrfeedback_bot](https://t.me/kadrfeedback_bot). Username уже указан в основном и тестовом HTML. Для базы с применённой миграцией v30 этот этап завершён.

## Railway

1. Распакуйте архив в свой репозиторий. Добавьте в Railway сервис из этого репозитория и установите **Root Directory** `/bot`. Railway соберёт включённый Dockerfile. Это фоновый процесс. Порт, публичный домен и проверка HTTP ему не нужны.
2. Добавьте один постоянный **Volume**, путь подключения `/data`. Оставьте одну реплику и отключите Serverless, если он включён. Диск хранит позицию очереди Telegram и связь сообщений с заявками.
3. В **Variables** добавьте параметры из таблицы. Секреты вводите в Railway. В файлах сайта этих значений нет.
4. Запустите Deploy. При `TELEGRAM_ADMIN_ID=0` отправьте боту `/id`. Замените `0` полученным числом, дождитесь перезапуска и отправьте боту `/start`.
5. С сайта отправьте тестовую заявку. В Telegram должно прийти уведомление. Ответьте на сообщение или нажмите «Займусь этим». Проверьте ответ в «Моих заявках» на сайте. Для обратного теста отправьте боту `/idea Тест`.

| Переменная | Значение |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Текущий токен из BotFather |
| `SUPABASE_URL` | URL того же проекта Supabase, который подключён на сайте |
| `SUPABASE_SERVICE_ROLE_KEY` | Серверный `sb_secret_…` или действующий legacy `service_role` |
| `TELEGRAM_ADMIN_ID` | Ваш числовой Telegram ID. `0` включает режим получения ID через `/id`. |
| `FEEDBACK_BOT_DB` | `/data/feedback-bot.sqlite3` |

После запуска Railway закройте локальную копию бота. Одновременно держите один процесс с этим токеном.

## Разовая проверка на Windows

Откройте PowerShell в папке `bot/`. Python 3.10+ использует встроенные библиотеки. Ключи ниже вводятся в приглашении и действуют в текущем окне.

```powershell
$env:SUPABASE_URL = Read-Host "URL проекта Supabase"
$env:TELEGRAM_BOT_TOKEN = [System.Net.NetworkCredential]::new('', (Read-Host "Токен Telegram" -AsSecureString)).Password
$env:SUPABASE_SERVICE_ROLE_KEY = [System.Net.NetworkCredential]::new('', (Read-Host "Серверный ключ Supabase" -AsSecureString)).Password
$env:TELEGRAM_ADMIN_ID = "0"
py .\feedback_bot.py
```

Отправьте боту `/id`, нажмите Ctrl+C в PowerShell, задайте полученное число через `$env:TELEGRAM_ADMIN_ID = "ВАШ_ID"`, повторите `py .\feedback_bot.py` и напишите боту `/start`.


## Обновление с v30

Остановите бота через Ctrl+C и замените `feedback_bot.py`. SQLite-файл `feedback-bot.sqlite3` оставьте на месте. Запустите скрипт снова из той же папки и отправьте боту `/start`. В Telegram появятся кнопки для отправки ошибки, идеи и просмотра последних восьми заявок. Чтобы посмотреть полную переписку, откройте заявку на сайте. Для этого обновления новая миграция SQL не нужна.
