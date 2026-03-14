# Keyoku Bot

Your personal AI bot with persistent memory. Clone, init, run.

Powered by [OpenClaw](https://github.com/openclaw/openclaw) + [Keyoku](https://github.com/keyoku-ai/keyoku-engine).

## What You Get

- AI chatbot on **Telegram**, **Discord**, or via API
- **Persistent memory** across conversations — your bot remembers things
- **Automatic heartbeat** check-ins (reminders, deadlines, follow-ups)
- **Customizable personality** — edit two markdown files

## Quick Start

**Prerequisites:** [Docker Desktop](https://docs.docker.com/get-docker/) + an LLM API key (OpenAI, Anthropic, or Gemini)

```bash
# 1. Clone this repo
git clone https://github.com/keyoku-ai/keyoku-bot.git
cd keyoku-bot

# 2. Run the setup wizard
npx @keyoku/bot init

# 3. Start the bot
docker compose up -d
```

That's it. Message your bot on Telegram or Discord.

## How It Works

```
User (Telegram/Discord) → OpenClaw Gateway → LLM (your choice)
                                    ↕
                              Keyoku Memory Engine
                          (auto-recall, auto-capture,
                           heartbeat, knowledge graph)
```

- **OpenClaw** handles the messaging infrastructure (channels, sessions, tool use)
- **Keyoku** handles persistent memory (semantic search, entity extraction, scheduled reminders)
- The LLM never sees raw infrastructure — it just knows things about users naturally

## Customization

### Change the bot's personality

Edit `workspace/IDENTITY.md` (name, vibe) and `workspace/SOUL.md` (behavior).

Changes take effect after restarting: `docker compose restart`

### Change the LLM model

Edit `.env` and update `BOT_MODEL`:

```env
# OpenAI
BOT_MODEL=openai/gpt-4.1-mini

# Anthropic
BOT_MODEL=anthropic/claude-haiku-4-5

# Gemini
BOT_MODEL=gemini/gemini-2.5-flash
```

### Use a cheaper LLM for memory

Keyoku's extraction and embedding can run on a different (cheaper) model than your bot:

```env
KEYOKU_EXTRACTION_PROVIDER=gemini
KEYOKU_EXTRACTION_MODEL=gemini-3.1-flash-lite-preview
KEYOKU_EMBEDDING_PROVIDER=gemini
KEYOKU_EMBEDDING_MODEL=gemini-embedding-001
```

### Advanced: Edit OpenClaw config

The bot generates `openclaw.json` at startup from `openclaw.template.json` + your `.env`. For advanced configuration (subagent limits, channel policies, etc.), edit `openclaw.template.json` and rebuild:

```bash
docker compose build
docker compose up -d
```

## Channel Setup

- [Telegram setup guide](docs/telegram-setup.md)
- [Discord setup guide](docs/discord-setup.md)

## Useful Commands

```bash
# View logs
docker compose logs -f

# Restart after config changes
docker compose restart

# Stop the bot
docker compose down

# Rebuild after editing Dockerfile or template
docker compose build && docker compose up -d
```

## Dashboard

The OpenClaw control UI is available at `http://localhost:18789` after starting the bot.

## Architecture

| Component | Role |
|-----------|------|
| OpenClaw | Gateway, channels, agent sessions, tool orchestration |
| Keyoku Engine | Memory storage, semantic search, heartbeat, knowledge graph |
| Keyoku Plugin | Connects OpenClaw to Keyoku (auto-recall, auto-capture, heartbeat) |
| Your LLM | Powers conversations (OpenAI, Anthropic, or Gemini) |

## License

MIT
