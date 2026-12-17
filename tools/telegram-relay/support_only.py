"""Общий Telegram-бот. Секрет бота остаётся только на ПК владельца."""
from __future__ import annotations

import asyncio
import logging
import os
from pathlib import Path
import sqlite3

import aiohttp
from aiohttp import web

USERNAME = "songrequest_streamer_bot"
ROOT = Path(__file__).resolve().parent

async def main():
    token=os.environ.get('SONGREQUEST_COMMON_BOT_TOKEN','')
    if not token:raise RuntimeError('Token not configured')
    runtime=ROOT/'runtime'
    runtime.mkdir(exist_ok=True)
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=40)) as session:
        async def api(method,payload,files=()):
            if files:
                data=aiohttp.FormData()
                for key,value in payload.items():data.add_field(key,str(value))
                for name,filename,content in files:data.add_field(name,content,filename=filename)
                kwargs={'data':data}
            else:kwargs={'json':payload}
            async with session.post('https://api.telegram.org/bot'+token+'/'+method,**kwargs) as response:
                result=await response.json()
                if not result.get('ok'):
                    return {'ok':False,'error_code':result.get('error_code',response.status),'parameters':result.get('parameters',{})}
                return result
        identity=await api('getMe',{})
        if not identity.get('ok') or identity['result'].get('username','').lower()!=USERNAME:
            raise RuntimeError('Wrong bot token')
        hook=await api('getWebhookInfo',{})
        if not hook.get('ok') or hook['result'].get('url'):raise RuntimeError('Existing webhook; not changed')
        # Keep the launcher's single-instance check without exposing legacy endpoints.
        status = {"mode":"support","bot":USERNAME,"menu_verified":False,"telegram_online":False}
        async def health(request):
            return web.json_response(status)
        app = web.Application()
        app.router.add_get("/health", health)
        runner = web.AppRunner(app, access_log=None)
        await runner.setup()
        try:
            await web.TCPSite(runner,"127.0.0.1",8980).start()
            await support_only(api, runtime / "relay.sqlite", status)
        finally:
            await runner.cleanup()


async def support_only(api, path, status):
    """Retain the Telegram cursor. Never consume old commands or queued reports."""
    with sqlite3.connect(path) as db:
        db.execute("CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)")
        row = db.execute("SELECT value FROM settings WHERE key='offset'").fetchone()
        offset = int(row[0]) if row else 0
        commands = [{"command":"support", "description":"Связаться с поддержкой"}]
        for scope in ("default", "all_private_chats"):
            result = await api("setMyCommands", {"commands": commands, "scope":{"type":scope}})
            if not result.get("ok"):
                raise RuntimeError("Cannot update support menu")
            check = await api("getMyCommands", {"scope":{"type":scope}})
            if check.get("result") != commands:
                raise RuntimeError("Support menu verification failed")
        status["menu_verified"] = True
        while True:
            result = await api("getUpdates", {"offset":offset, "timeout":25 if status["telegram_online"] else 1,
                                             "allowed_updates":["message","callback_query"]})
            if not result.get("ok"):
                raise RuntimeError("Telegram poll rejected")
            status["telegram_online"] = True
            for update in result["result"]:
                await support_reply(api, update)
                offset = update["update_id"] + 1
                db.execute("INSERT OR REPLACE INTO settings(key,value) VALUES('offset',?)",(str(offset),))
                db.commit()


async def support_reply(api, update):
    callback = update.get("callback_query", {})
    if callback:
        await api("answerCallbackQuery", {"callback_query_id": callback["id"],
                                          "text":"Управление отключено. Доступна поддержка."})
    chat = (callback or update).get("message", {}).get("chat", {})
    if chat.get("type") != "private":
        return
    result = await api("sendMessage", {
        "chat_id":chat["id"],
        "text":"Здесь доступна только поддержка songrequest. Чтобы отправить обращение, открой чат по кнопке и нажми «Старт». Не отправляй ключи или пароли.",
        "reply_markup":{"inline_keyboard":[[{"text":"Написать в поддержку",
                        "url":"https://t.me/songrequest_wrapped_bot?start=support"}]]}})
    if not result.get("ok") and result.get("error_code") not in (400,403):
        raise RuntimeError("Support reply failed")


if __name__=='__main__':
    logging.basicConfig(level=logging.WARNING,format='%(asctime)s %(levelname)s %(message)s')
    try:asyncio.run(main())
    except KeyboardInterrupt:pass
    except Exception as error:
        logging.error('Общий бот остановлен: %s',type(error).__name__)
        raise SystemExit(1) from None
