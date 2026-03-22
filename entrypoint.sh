#!/bin/bash
set -e

TEMPLATE="/home/node/.openclaw/openclaw.template.json"
CONFIG="/home/node/.openclaw/openclaw.json"

# Generate openclaw.json from template + env vars
envsubst < "$TEMPLATE" > /tmp/openclaw-base.json

# Inject channel config based on BOT_CHANNEL
case "${BOT_CHANNEL:-}" in
  telegram)
    jq '.channels.telegram = {
      "dmPolicy": "open",
      "allowFrom": ["*"],
      "groupPolicy": "open",
      "groups": { "*": { "requireMention": false } },
      "actions": { "reactions": true, "sendMessage": true }
    }' /tmp/openclaw-base.json > "$CONFIG"
    ;;
  discord)
    jq '.channels.discord = {
      "dmPolicy": "open",
      "allowFrom": ["*"],
      "actions": { "reactions": true, "sendMessage": true }
    }' /tmp/openclaw-base.json > "$CONFIG"
    ;;
  *)
    cp /tmp/openclaw-base.json "$CONFIG"
    ;;
esac

rm -f /tmp/openclaw-base.json

echo "[keyoku-bot] Config generated for channel: ${BOT_CHANNEL:-api-only}"

# Start Keyoku engine in the background
echo "[keyoku-bot] Starting keyoku-engine on port ${KEYOKU_PORT:-18900}..."
keyoku -db "${KEYOKU_DB_PATH:-/data/keyoku.db}" -port "${KEYOKU_PORT:-18900}" &

# Wait for keyoku to be ready
for i in $(seq 1 30); do
  if curl -sf http://localhost:${KEYOKU_PORT:-18900}/api/v1/health > /dev/null 2>&1; then
    echo "[keyoku-bot] keyoku-engine ready"
    break
  fi
  sleep 1
done

# Background version check (non-blocking)
(
  CURRENT=$(curl -sf http://localhost:${KEYOKU_PORT:-18900}/api/v1/health | jq -r '.version // empty')
  LATEST=$(curl -sf https://api.github.com/repos/keyoku-ai/keyoku-engine/releases/latest | jq -r '.tag_name // empty')
  if [ -n "$CURRENT" ] && [ -n "$LATEST" ] && [ "$CURRENT" != "$LATEST" ] && [ "v$CURRENT" != "$LATEST" ]; then
    echo "[keyoku-bot] Update available: $CURRENT → $LATEST"
    echo "[keyoku-bot] Rebuild image to update: docker compose build --no-cache && docker compose up -d"
  fi
) &

# Start OpenClaw gateway
echo "[keyoku-bot] Starting OpenClaw gateway..."
exec node openclaw.mjs gateway --allow-unconfigured --bind lan --port 18789
