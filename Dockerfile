# syntax=docker/dockerfile:1
# Keyoku Bot — AI bot with persistent memory, powered by OpenClaw + Keyoku.

FROM ghcr.io/openclaw/openclaw:2026.3.8

USER root

# Install jq (channel config injection) + gettext-base (envsubst)
RUN apt-get update -qq \
    && apt-get install -y -qq jq gettext-base \
    && rm -rf /var/lib/apt/lists/*

# Create directories
RUN mkdir -p /data \
    /home/node/.openclaw/agents \
    /home/node/.openclaw/credentials \
    /home/node/.openclaw/workspace \
    && chown -R node:node /data /home/node/.openclaw

# Bake workspace (persona + skills)
COPY --chown=node:node workspace/ /home/node/.openclaw/workspace/

# OpenClaw config template (rendered at runtime by entrypoint.sh)
COPY --chown=node:node openclaw.template.json /home/node/.openclaw/openclaw.template.json

# Install Keyoku engine binary + plugin
COPY scripts/install-keyoku.sh /tmp/install-keyoku.sh
RUN bash /tmp/install-keyoku.sh && rm /tmp/install-keyoku.sh

# Entrypoint: generate config from env vars, then start gateway
COPY --chown=node:node entrypoint.sh /home/node/entrypoint.sh
RUN chmod +x /home/node/entrypoint.sh

ENV HOME=/home/node
USER node

EXPOSE 18789 18900

ENTRYPOINT ["/home/node/entrypoint.sh"]
