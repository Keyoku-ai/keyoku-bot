# Telegram Bot Setup

## Create a Telegram Bot

1. Open Telegram and search for **@BotFather**
2. Send `/newbot`
3. Choose a **name** for your bot (display name, e.g. "My Memory Bot")
4. Choose a **username** (must end in `bot`, e.g. `my_memory_bot`)
5. BotFather will give you a **bot token** — copy it

The token looks like: `1234567890:ABCdefGhIjKlMnOpQrStUvWxYz`

## Use the Token

Paste the token when `keyoku-bot init` asks for it, or add it to your `.env`:

```
TELEGRAM_BOT_TOKEN=your-token-here
BOT_CHANNEL=telegram
```

## Optional: Group Setup

To use the bot in a group chat:

1. Add the bot to your group
2. The bot will respond to all messages (no @mention required by default)
3. To change this, edit `openclaw.template.json` and set `requireMention: true`

## Start Chatting

After running `docker compose up -d`, open Telegram and message your bot directly. It will respond using the LLM you configured.
