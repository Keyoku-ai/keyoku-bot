#!/bin/bash
# Install Keyoku engine binary + OpenClaw plugin into the Docker image.
# Runs during `docker build` as root.
set -e

# Fetch latest release tag from GitHub API (falls back to hardcoded if offline)
KEYOKU_VERSION=$(curl -fsSL https://api.github.com/repos/keyoku-ai/keyoku-engine/releases/latest | grep -o '"tag_name": *"[^"]*"' | head -1 | cut -d'"' -f4) || true
if [ -z "$KEYOKU_VERSION" ]; then
  KEYOKU_VERSION="v0.4.1"
  echo "[install-keyoku] Could not fetch latest version, using fallback ${KEYOKU_VERSION}"
fi
ARCH=$(dpkg --print-architecture)  # amd64 or arm64

# Map Debian arch to Go arch
case "$ARCH" in
  amd64) GO_ARCH="amd64" ;;
  arm64) GO_ARCH="arm64" ;;
  *) echo "Unsupported architecture: $ARCH" && exit 1 ;;
esac

echo "[install-keyoku] Downloading keyoku-engine ${KEYOKU_VERSION} for linux/${GO_ARCH}..."

# Download engine binary
DOWNLOAD_URL="https://github.com/keyoku-ai/keyoku-engine/releases/download/${KEYOKU_VERSION}/keyoku-server-linux-${GO_ARCH}"
curl -fsSL "$DOWNLOAD_URL" -o /usr/local/bin/keyoku
chmod +x /usr/local/bin/keyoku

echo "[install-keyoku] Engine binary installed to /usr/local/bin/keyoku"

# Install OpenClaw plugin
PLUGIN_DIR="/home/node/.openclaw/extensions/keyoku-memory"
mkdir -p "$PLUGIN_DIR/skills/keyoku-memory"

# Install @keyoku/openclaw npm package (provides the plugin)
cd "$PLUGIN_DIR"
npm init -y --silent > /dev/null 2>&1
npm install --silent @keyoku/openclaw@latest @keyoku/memory@latest @keyoku/types@latest 2>&1

# Create plugin entry point
cat > "$PLUGIN_DIR/index.js" << 'ENTRY'
const keyokuMemory = require('@keyoku/openclaw');
module.exports = keyokuMemory.default || keyokuMemory;
ENTRY

# Create plugin manifest
cat > "$PLUGIN_DIR/openclaw.plugin.json" << 'MANIFEST'
{
  "id": "keyoku-memory",
  "kind": "memory",
  "skills": ["skills/keyoku-memory"],
  "configSchema": {
    "type": "object",
    "additionalProperties": true,
    "properties": {
      "keyokuUrl": { "type": "string" },
      "autoCapture": { "type": "boolean" },
      "autoRecall": { "type": "boolean" },
      "heartbeat": { "type": "boolean" },
      "topK": { "type": "number", "minimum": 1, "maximum": 20 },
      "autonomy": { "type": "string", "enum": ["observe", "suggest", "act"] }
    }
  }
}
MANIFEST

# Copy SKILL.md into plugin skills directory
cp /home/node/.openclaw/workspace/skills/keyoku-memory/SKILL.md "$PLUGIN_DIR/skills/keyoku-memory/SKILL.md"

# Fix ownership
chown -R node:node "$PLUGIN_DIR"

echo "[install-keyoku] Plugin installed to $PLUGIN_DIR"
echo "[install-keyoku] Done!"
