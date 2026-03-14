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
echo "[keyoku-bot] Starting OpenClaw gateway..."

exec node openclaw.mjs gateway --allow-unconfigured --bind lan --port 18789
