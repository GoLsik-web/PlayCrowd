import unittest
from unittest.mock import AsyncMock
from support_only import support_reply


class SupportOnly(unittest.IsolatedAsyncioTestCase):
    async def test_old_controls_and_private_messages(self):
        for text in ["/start", "/skip", "/recap", "private text"]:
            api = AsyncMock(return_value={"ok": True})
            await support_reply(api, {"message":{"text": text, "chat":{"type":"private", "id":7}}})
            method, payload = api.await_args.args
            self.assertEqual(method, "sendMessage")
            self.assertNotIn(text, payload["text"])
            self.assertEqual(payload["reply_markup"]["inline_keyboard"][0][0]["url"],
                             "https://t.me/songrequest_wrapped_bot?start=support")

    async def test_no_group_and_no_remote(self):
        api = AsyncMock(return_value={"ok": True})
        await support_reply(api, {"message":{"chat":{"type":"group"}}})
        api.assert_not_awaited()
        await support_reply(api, {"callback_query":{"id":"a", "data":"skip"}})
        self.assertEqual(api.await_args.args[0], "answerCallbackQuery")
