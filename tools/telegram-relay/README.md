# Поддержка songrequest

@songrequest_streamer_bot открывает чат @songrequest_wrapped_bot по кнопке «Написать в поддержку». Пользователь отправляет обращение в этом чате. Администратор отвечает реплаем на полученное обращение.

Windows запускает relay.py через telegram-relay.exe. Точка входа использует support_only.py. Из прежней БД читается только позиция обновлений Telegram. Отчёты, команды, привязки и удалённый доступ отключены. legacy_relay_fixture.py используется только тестами.

Проверка через GET http://127.0.0.1:8980/health должна показать mode=support, menu_verified=true и telegram_online=true. Для тестов используй python -m unittest discover.

Обработчик обращений находится в C:/Projects/kwork-songrequest-bot/songrequest-remote/support_runner.py. Автозапуск через HKCU Run SongrequestSupport. Очередь обращений хранится в support-inbox.sqlite. Не запускай второй обработчик для того же бота.
