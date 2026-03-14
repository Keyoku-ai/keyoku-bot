# Discord Bot Setup

## Create a Discord Application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **New Application** and give it a name
3. Go to **Bot** in the left sidebar
4. Click **Reset Token** to generate a bot token — copy it
5. Under **Privileged Gateway Intents**, enable:
   - **Message Content Intent** (required)

## Use the Token

Paste the bot token and application ID when `keyoku-bot init` asks, or add them to your `.env`:

```
DISCORD_BOT_TOKEN=your-bot-token
DISCORD_APP_ID=your-application-id
BOT_CHANNEL=discord
```

The Application ID is on the **General Information** page.

## Invite the Bot to Your Server

Use this URL (replace `YOUR_APP_ID`):

```
https://discord.com/oauth2/authorize?client_id=YOUR_APP_ID&permissions=274877910016&scope=bot
```

This grants the bot permission to read and send messages.

## Start Chatting

After running `docker compose up -d`, the bot will appear online in your server. Send a message in any channel and it will respond.
