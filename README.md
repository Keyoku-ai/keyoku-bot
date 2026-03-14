<div align="center">

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.svg">
    <img alt="keyoku-bot" src="assets/banner-light.svg" width="800">
  </picture>

  <p>
    <strong>Your AI bot with persistent memory.</strong><br>
    <sub>Clone. Init. Run. It remembers everything.</sub>
  </p>

  <p>
    <a href="#quick-start">Quick Start</a> &bull;
    <a href="#how-it-works">How It Works</a> &bull;
    <a href="#customization">Customization</a> &bull;
    <a href="#channels">Channels</a>
  </p>

  [![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker&logoColor=white)](https://docs.docker.com/get-docker/)
  [![OpenClaw](https://img.shields.io/badge/OpenClaw-powered-6366f1?style=flat-square)](https://github.com/openclaw/openclaw)
  [![Keyoku](https://img.shields.io/badge/Keyoku-memory-a78bfa?style=flat-square)](https://github.com/keyoku-ai/keyoku-engine)
  [![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

</div>

<br>

## What You Get

<table>
<tr>
<td width="50%">

**Conversations with memory** — your bot remembers facts, preferences, relationships, and plans across every conversation. No context window limits.

</td>
<td width="50%">

**Proactive awareness** — a heartbeat system surfaces deadlines, follow-ups, and reminders without being asked. Your bot just *knows*.

</td>
</tr>
<tr>
<td width="50%">

**Any LLM, any channel** — bring your own model (OpenAI, Anthropic, Gemini) and deploy to Telegram, Discord, or API.

</td>
<td width="50%">

**Your personality** — two markdown files define who your bot is. Change the name, vibe, and behavior in seconds.

</td>
</tr>
</table>

<br>

## Quick Start

**Prerequisites:** [Docker Desktop](https://docs.docker.com/get-docker/) + an LLM API key (or a ChatGPT subscription)

```bash
git clone https://github.com/keyoku-ai/keyoku-bot.git
cd keyoku-bot
npx @keyoku/bot init
docker compose up -d
```

The setup wizard asks for your LLM provider, API key, and channel — then generates everything. Message your bot on Telegram or Discord.

<br>

## How It Works

```
                  ┌───────────────────────────┐
                  │          Your LLM         │
                  │   (OpenAI / Anthropic /   │
                  │          Gemini)          │
                  └─────────────┬─────────────┘
                                │
  ┌──────────────┐    ┌────────▼────────┐    ┌──────────────────┐
  │  Telegram    │◀──▶│    OpenClaw     │◀──▶│  Keyoku Engine   │
  │  Discord     │    │    Gateway      │    │                  │
  │  API         │    │                 │    │  Memory storage  │
  └──────────────┘    │  Sessions       │    │  Semantic search │
                      │  Tool use       │    │  Knowledge graph │
                      │  Channels       │    │  Heartbeat       │
                      └─────────────────┘    │  Scheduled tasks │
                                             └──────────────────┘
```

| Layer | What It Does |
|-------|-------------|
| **OpenClaw** | Messaging gateway — handles channels, sessions, tool orchestration |
| **Keyoku Engine** | Memory backend — semantic search, entity extraction, heartbeat signals |
| **Keyoku Plugin** | Glue layer — auto-recall before responses, auto-capture after, heartbeat integration |
| **Your LLM** | Powers conversations — never sees infrastructure, just knows things naturally |

The bot stores memories automatically. When a user says something important, Keyoku extracts entities, relationships, and facts. On the next conversation, relevant memories are injected into context — the LLM references them naturally without mentioning any system.

<br>

## Customization

### Personality

Edit two files, restart:

| File | What It Controls |
|------|-----------------|
| `workspace/IDENTITY.md` | Name, vibe, style |
| `workspace/SOUL.md` | Behavior, capabilities, boundaries |

```bash
docker compose restart
```

### LLM Model

Edit `.env`:

```env
# OpenAI (API key)
BOT_MODEL=openai/gpt-5.4

# OpenAI (ChatGPT subscription — no API key)
BOT_MODEL=openai-codex/gpt-5.4

# Anthropic
BOT_MODEL=anthropic/claude-sonnet-4-6

# Gemini
BOT_MODEL=gemini/gemini-2.5-flash
```

### ChatGPT OAuth (No API Key)

If you have a ChatGPT or Codex subscription, you can use it instead of an API key. Select **"OpenAI (ChatGPT subscription)"** during `npx @keyoku/bot init`, then authenticate after the bot starts:

```bash
docker exec -it keyoku-bot-keyoku-bot-1 \
  openclaw models auth login --provider openai-codex
```

This opens your browser for OAuth sign-in. Tokens are stored securely inside the container and refresh automatically — no API key needed.

### Memory LLM (Separate, Cheaper)

Keyoku's extraction and embedding can run on a different model than your bot:

```env
KEYOKU_EXTRACTION_PROVIDER=gemini
KEYOKU_EXTRACTION_MODEL=gemini-3.1-flash-lite-preview
KEYOKU_EMBEDDING_PROVIDER=gemini
KEYOKU_EMBEDDING_MODEL=gemini-embedding-001
```

> [!NOTE]
> Gemini offers a generous free tier for extraction and embeddings — ideal for keeping costs low while your bot LLM handles the heavy lifting.

### Advanced Config

The bot generates `openclaw.json` at startup from `openclaw.template.json` + `.env`. For subagent limits, channel policies, or plugin tuning:

```bash
# Edit the template, then rebuild
vim openclaw.template.json
docker compose build && docker compose up -d
```

<br>

## Channels

<table>
<tr>
<th width="33%">Telegram</th>
<th width="33%">Discord</th>
<th width="33%">API Only</th>
</tr>
<tr>
<td>

Create a bot via [@BotFather](https://t.me/BotFather), paste the token during init.

[Full guide →](docs/telegram-setup.md)

</td>
<td>

Create an app at the [Developer Portal](https://discord.com/developers/applications), enable Message Content intent.

[Full guide →](docs/discord-setup.md)

</td>
<td>

Skip the channel step during init. Access your bot via the OpenClaw API at `localhost:18790`.

</td>
</tr>
</table>

<br>

## Commands

```bash
# Docker
docker compose logs -f          # View logs
docker compose restart          # Apply config changes
docker compose down             # Stop the bot
docker compose up -d            # Start the bot

# Diagnostics
npx @keyoku/bot status          # Health, memory stats, watcher, config
npx @keyoku/bot search "query"  # Test memory recall
npx @keyoku/bot memories        # List stored memories
npx @keyoku/bot watcher         # Watcher status and tick history
```

Dashboard: `http://localhost:18790`

<br>

## Project Structure

```
keyoku-bot/
├── .env                        # Your config (generated by init, gitignored)
├── docker-compose.yml          # Container orchestration
├── Dockerfile                  # Extends OpenClaw + installs Keyoku
├── entrypoint.sh               # Generates openclaw.json at startup
├── openclaw.template.json      # Config template (env var substitution)
├── cli/                        # npx @keyoku/bot CLI
│   └── src/
│       ├── index.ts            # CLI entry point
│       ├── init.ts             # Setup wizard logic
│       ├── status.ts           # Diagnostic commands (status, search, memories, watcher)
│       ├── constants.ts        # Providers, models, channels
│       └── prompts.ts          # Interactive prompts
├── scripts/
│   └── install-keyoku.sh       # Installs engine + plugin in Docker
└── workspace/
    ├── IDENTITY.md             # Bot personality
    ├── SOUL.md                 # Behavior rules
    └── skills/
        └── keyoku-memory/
            └── SKILL.md        # Memory system instructions for the LLM
```

<br>

## Built With

<table>
<tr>
<td align="center" width="33%">
<a href="https://github.com/openclaw/openclaw"><strong>OpenClaw</strong></a><br>
<sub>Agent gateway</sub>
</td>
<td align="center" width="33%">
<a href="https://github.com/keyoku-ai/keyoku-engine"><strong>Keyoku Engine</strong></a><br>
<sub>Memory backend</sub>
</td>
<td align="center" width="33%">
<a href="https://github.com/keyoku-ai/keyoku"><strong>Keyoku Plugin</strong></a><br>
<sub>OpenClaw integration</sub>
</td>
</tr>
</table>

<br>

## License

MIT — use it however you want.

<div align="center">
<sub>Built by <a href="https://keyoku.ai">Keyoku</a></sub>
</div>
