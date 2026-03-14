/**
 * Keyoku Bot init — interactive setup wizard.
 *
 * Generates a .env file with all configuration, then optionally
 * starts the bot via docker compose.
 */

import { writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';

import { c, BANNER, BOT_PROVIDERS, BOT_MODELS, EXTRACTION_MODELS, EMBEDDING_PROVIDERS, CHANNELS } from './constants.js';
import { prompt, promptSecret, choose, confirm, stepHeader, log, success, warn, info, fail, closeTtyReadline, setTotalSteps } from './prompts.js';

/** Find the project root by walking up from cwd looking for docker-compose.yml */
function findProjectRoot(): string {
  let dir = process.cwd();
  while (true) {
    if (existsSync(join(dir, 'docker-compose.yml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break; // reached filesystem root
    dir = parent;
  }
  // Fallback: cwd (npx case where user is already in project root)
  return process.cwd();
}

export async function runInit(): Promise<void> {
  // ── Banner ──
  console.log(BANNER);
  console.log(`  ${c.gray}AI bot with persistent memory${c.reset}  ${c.dim}v0.1.0${c.reset}`);
  console.log(`  ${c.indigo}${'━'.repeat(52)}${c.reset}`);
  console.log('');

  setTotalSteps(9);

  // Resolve project root (where docker-compose.yml lives)
  const projectRoot = findProjectRoot();

  // Track collected env vars
  const env: Record<string, string> = {};
  const collectedKeys: Set<string> = new Set(); // which API key env vars we already have

  // ── Step 1: Prerequisites ──

  stepHeader('Checking prerequisites');

  try {
    execSync('docker --version', { stdio: 'pipe' });
    success('Docker found');
  } catch {
    fail('Docker not found');
    log('Install Docker Desktop: https://docs.docker.com/get-docker/');
    process.exit(1);
  }

  try {
    execSync('docker compose version', { stdio: 'pipe' });
    success('Docker Compose found');
  } catch {
    fail('Docker Compose not found');
    log('Docker Compose is included with Docker Desktop');
    log('Install: https://docs.docker.com/compose/install/');
    process.exit(1);
  }

  // ── Step 2: Bot LLM Provider ──

  stepHeader('Bot LLM provider');
  log('This powers your bot\'s conversations.');

  const botProvider = await choose(
    'Which LLM provider?',
    BOT_PROVIDERS.map(p => ({
      label: p.label,
      value: p.value,
      desc: p.value === 'openai-codex' ? 'No API key needed' : undefined,
    })),
    0,
  );

  const useOAuth = botProvider === 'openai-codex';
  const providerInfo = BOT_PROVIDERS.find(p => p.value === botProvider)!;

  // ── Step 3: Bot Model ──

  stepHeader('Bot model');

  const models = BOT_MODELS[botProvider] ?? [];
  const botModel = await choose('Which model?', models, 0);
  env['BOT_MODEL'] = botModel;
  success(`Model: ${botModel}`);

  // ── Step 4: Bot API Key (or OAuth notice) ──

  if (useOAuth) {
    stepHeader('ChatGPT OAuth');
    info('No API key needed — you\'ll sign in with your ChatGPT account.');
    log('After the bot starts, run this command to authenticate:');
    console.log('');
    console.log(`  ${c.cyan}docker exec -it keyoku-bot-keyoku-bot-1 \\${c.reset}`);
    console.log(`  ${c.cyan}  openclaw models auth login --provider openai-codex${c.reset}`);
    console.log('');
    log('This opens a browser for OAuth sign-in. Your tokens are stored');
    log('securely inside the container and refresh automatically.');
    success('Will configure OAuth after launch');
  } else {
    stepHeader('API key');

    const existingKey = process.env[providerInfo.keyEnv];
    if (existingKey) {
      info(`Found ${providerInfo.keyEnv} in environment`);
      env[providerInfo.keyEnv] = existingKey;
      collectedKeys.add(providerInfo.keyEnv);
    } else {
      log(`Get your API key from the ${providerInfo.label} dashboard.`);
      if (botProvider === 'openai') log('https://platform.openai.com/api-keys');
      if (botProvider === 'anthropic') log('https://console.anthropic.com/settings/keys');
      if (botProvider === 'gemini') log('https://aistudio.google.com/apikey');
      console.log('');

      const key = await promptSecret(`${providerInfo.label} API key:`);
      if (!key) {
        fail('API key is required');
        process.exit(1);
      }
      env[providerInfo.keyEnv] = key;
      collectedKeys.add(providerInfo.keyEnv);
      success('API key saved');
    }
  }

  // ── Step 5: Keyoku Extraction LLM ──

  stepHeader('Memory extraction LLM');
  log('Keyoku uses a separate LLM for memory extraction (can be cheaper).');

  // openai-codex uses OAuth (no API key) — can't be used for extraction
  const extractionOptions = useOAuth
    ? [
        { label: 'Google Gemini', value: 'gemini', desc: 'Cheapest option' },
        { label: 'OpenAI (API key)', value: 'openai', desc: 'Requires separate API key' },
        { label: 'Anthropic', value: 'anthropic', desc: 'Requires API key' },
      ]
    : [
        { label: `Same as bot (${providerInfo.label})`, value: botProvider, desc: 'No extra key needed' },
        ...BOT_PROVIDERS.filter(p => p.value !== botProvider && p.value !== 'openai-codex').map(p => ({
          label: p.label,
          value: p.value,
          desc: p.value === 'gemini' ? 'Cheapest option' : undefined,
        })),
      ];

  const extractionProvider = await choose('Extraction provider?', extractionOptions, 0);
  env['KEYOKU_EXTRACTION_PROVIDER'] = extractionProvider;

  // Choose extraction model
  const extractionModels = EXTRACTION_MODELS[extractionProvider] ?? [];
  if (extractionModels.length > 0) {
    const extractionModel = await choose('Extraction model?', extractionModels, 0);
    env['KEYOKU_EXTRACTION_MODEL'] = extractionModel;
    success(`Extraction: ${extractionProvider}/${extractionModel}`);
  }

  // Get extraction API key if different provider
  const extractionKeyEnv = BOT_PROVIDERS.find(p => p.value === extractionProvider)?.keyEnv;
  if (extractionKeyEnv && !collectedKeys.has(extractionKeyEnv)) {
    const existingExKey = process.env[extractionKeyEnv];
    if (existingExKey) {
      info(`Found ${extractionKeyEnv} in environment`);
      env[extractionKeyEnv] = existingExKey;
    } else {
      const exKey = await promptSecret(`${extractionProvider} API key (for extraction):`);
      if (!exKey) {
        fail('Extraction API key is required');
        process.exit(1);
      }
      env[extractionKeyEnv] = exKey;
    }
    collectedKeys.add(extractionKeyEnv);
  }

  // ── Step 6: Keyoku Embedding LLM ──

  stepHeader('Embedding provider');
  log('Embeddings power semantic memory search.');

  // Default to Gemini if key already collected, otherwise match extraction provider
  const defaultEmbeddingIdx = collectedKeys.has('GEMINI_API_KEY') ? 0 :
    collectedKeys.has('OPENAI_API_KEY') ? 1 : 0;

  const embeddingProvider = await choose('Embedding provider?', EMBEDDING_PROVIDERS, defaultEmbeddingIdx);
  const embeddingInfo = EMBEDDING_PROVIDERS.find(p => p.value === embeddingProvider)!;
  env['KEYOKU_EMBEDDING_PROVIDER'] = embeddingProvider;
  env['KEYOKU_EMBEDDING_MODEL'] = embeddingInfo.model;
  success(`Embeddings: ${embeddingProvider}/${embeddingInfo.model}`);

  // Get embedding API key if not already collected
  if (!collectedKeys.has(embeddingInfo.keyEnv)) {
    const existingEmbKey = process.env[embeddingInfo.keyEnv];
    if (existingEmbKey) {
      info(`Found ${embeddingInfo.keyEnv} in environment`);
      env[embeddingInfo.keyEnv] = existingEmbKey;
    } else {
      const embKey = await promptSecret(`${embeddingProvider} API key (for embeddings):`);
      if (!embKey) {
        fail('Embedding API key is required');
        process.exit(1);
      }
      env[embeddingInfo.keyEnv] = embKey;
    }
    collectedKeys.add(embeddingInfo.keyEnv);
  }

  // ── Step 7: Channel ──

  stepHeader('Channel');
  log('How will users talk to your bot?');

  const channel = await choose('Channel?', CHANNELS, 0);

  if (channel !== 'none') {
    env['BOT_CHANNEL'] = channel;
  }

  // ── Step 8: Channel credentials ──

  if (channel === 'telegram') {
    stepHeader('Telegram setup');
    log('Create a bot via @BotFather on Telegram to get a token.');
    log('Guide: https://core.telegram.org/bots#how-do-i-create-a-bot');
    console.log('');
    const token = await promptSecret('Telegram bot token:');
    if (!token) {
      warn('No token provided — you can add TELEGRAM_BOT_TOKEN to .env later');
    } else {
      env['TELEGRAM_BOT_TOKEN'] = token;
      success('Telegram token saved');
    }
  } else if (channel === 'discord') {
    stepHeader('Discord setup');
    log('Create an application at https://discord.com/developers/applications');
    log('Enable the "Message Content" intent under Bot settings.');
    console.log('');
    const token = await promptSecret('Discord bot token:');
    if (token) {
      env['DISCORD_BOT_TOKEN'] = token;
      success('Discord token saved');
    }
    const appId = await prompt('Discord application ID:');
    if (appId) {
      env['DISCORD_APP_ID'] = appId;
    }
  } else {
    // Skip step count for channel credentials
    setTotalSteps(8);
  }

  // ── Generate .env ──

  const lastStep = channel === 'none' ? 'Generate config' : 'Generate config';
  stepHeader(lastStep);

  // Auto-generate secure tokens
  env['OPENCLAW_GATEWAY_TOKEN'] = randomBytes(32).toString('hex');
  env['KEYOKU_SESSION_TOKEN'] = randomBytes(32).toString('hex');

  // Keyoku defaults
  env['KEYOKU_DB_PATH'] = '/data/keyoku.db';
  env['KEYOKU_PORT'] = '18900';
  env['KEYOKU_WATCHER_AUTO_START'] = 'true';
  env['KEYOKU_ADAPTIVE_HEARTBEAT'] = 'true';
  env['KEYOKU_WATCHER_ENTITY_IDS'] = 'default';
  env['KEYOKU_WATCHER_BASE_INTERVAL'] = '300000';

  // Build .env content
  const lines: string[] = [
    '# ============================================',
    '# Keyoku Bot Configuration',
    '# Generated by: npx @keyoku/bot init',
    '# ============================================',
    '',
    '# Bot LLM',
    `BOT_MODEL=${env['BOT_MODEL']}`,
    '',
    '# API Keys',
  ];

  if (env['OPENAI_API_KEY']) lines.push(`OPENAI_API_KEY=${env['OPENAI_API_KEY']}`);
  if (env['ANTHROPIC_API_KEY']) lines.push(`ANTHROPIC_API_KEY=${env['ANTHROPIC_API_KEY']}`);
  if (env['GEMINI_API_KEY']) lines.push(`GEMINI_API_KEY=${env['GEMINI_API_KEY']}`);

  lines.push(
    '',
    '# Keyoku Memory Engine',
    `KEYOKU_EXTRACTION_PROVIDER=${env['KEYOKU_EXTRACTION_PROVIDER']}`,
    `KEYOKU_EXTRACTION_MODEL=${env['KEYOKU_EXTRACTION_MODEL']}`,
    `KEYOKU_EMBEDDING_PROVIDER=${env['KEYOKU_EMBEDDING_PROVIDER']}`,
    `KEYOKU_EMBEDDING_MODEL=${env['KEYOKU_EMBEDDING_MODEL']}`,
    `KEYOKU_SESSION_TOKEN=${env['KEYOKU_SESSION_TOKEN']}`,
    `KEYOKU_DB_PATH=${env['KEYOKU_DB_PATH']}`,
    `KEYOKU_PORT=${env['KEYOKU_PORT']}`,
    `KEYOKU_WATCHER_AUTO_START=${env['KEYOKU_WATCHER_AUTO_START']}`,
    `KEYOKU_ADAPTIVE_HEARTBEAT=${env['KEYOKU_ADAPTIVE_HEARTBEAT']}`,
    `KEYOKU_WATCHER_ENTITY_IDS=${env['KEYOKU_WATCHER_ENTITY_IDS']}`,
    `KEYOKU_WATCHER_BASE_INTERVAL=${env['KEYOKU_WATCHER_BASE_INTERVAL']}`,
    '',
    '# Gateway',
    `OPENCLAW_GATEWAY_TOKEN=${env['OPENCLAW_GATEWAY_TOKEN']}`,
  );

  if (env['BOT_CHANNEL']) {
    lines.push('', '# Channel', `BOT_CHANNEL=${env['BOT_CHANNEL']}`);
    if (env['TELEGRAM_BOT_TOKEN']) lines.push(`TELEGRAM_BOT_TOKEN=${env['TELEGRAM_BOT_TOKEN']}`);
    if (env['DISCORD_BOT_TOKEN']) lines.push(`DISCORD_BOT_TOKEN=${env['DISCORD_BOT_TOKEN']}`);
    if (env['DISCORD_APP_ID']) lines.push(`DISCORD_APP_ID=${env['DISCORD_APP_ID']}`);
  }

  lines.push('');

  const envPath = join(projectRoot, '.env');
  if (existsSync(envPath)) {
    const overwrite = await confirm('A .env file already exists. Overwrite?', false);
    if (!overwrite) {
      warn('Skipping .env generation');
      closeTtyReadline();
      return;
    }
  }

  writeFileSync(envPath, lines.join('\n'));
  success(`.env file written to ${envPath}`);

  // Generate docker-compose.yml if it doesn't exist
  const composePath = join(projectRoot, 'docker-compose.yml');
  if (!existsSync(composePath)) {
    const composeContent = `services:
  keyoku-bot:
    image: ghcr.io/keyoku-ai/keyoku-bot:latest
    ports:
      - "18790:18789"
      - "18900"
    env_file:
      - .env
    volumes:
      - bot-data:/data
      - bot-workspace:/home/node/.openclaw/workspace
      - bot-agents:/home/node/.openclaw/agents
      - bot-creds:/home/node/.openclaw/credentials
    init: true
    restart: unless-stopped

volumes:
  bot-data:
  bot-workspace:
  bot-agents:
  bot-creds:
`;
    writeFileSync(composePath, composeContent);
    success(`docker-compose.yml written to ${composePath}`);
  }

  // ── Launch ──

  console.log('');
  console.log(`  ${c.indigo}${c.bold}${'─'.repeat(50)}${c.reset}`);
  console.log('');

  const shouldStart = await confirm('Start the bot now?', true);

  if (shouldStart) {
    console.log('');
    info('Starting Keyoku Bot...');
    log('Running: docker compose up -d');
    console.log('');

    try {
      execSync('docker compose up -d', { stdio: 'inherit', cwd: projectRoot });
      console.log('');
      success('Keyoku Bot is running!');
    } catch {
      fail('Failed to start. Check Docker is running and try: docker compose up -d');
      closeTtyReadline();
      return;
    }
  }

  // ── Done ──

  console.log('');
  console.log(`  ${c.green}${c.bold}${'━'.repeat(52)}${c.reset}`);
  console.log(`  ${c.green}${c.bold}  ✔  Setup Complete${c.reset}`);
  console.log(`  ${c.green}${c.bold}${'━'.repeat(52)}${c.reset}`);
  console.log('');

  if (useOAuth) {
    warn('Run this to complete ChatGPT OAuth sign-in:');
    console.log('');
    console.log(`  ${c.cyan}docker exec -it keyoku-bot-keyoku-bot-1 \\${c.reset}`);
    console.log(`  ${c.cyan}  openclaw models auth login --provider openai-codex${c.reset}`);
    console.log('');
  }

  if (channel === 'telegram' && env['TELEGRAM_BOT_TOKEN']) {
    info('Message your bot on Telegram to start chatting');
  } else if (channel === 'discord' && env['DISCORD_BOT_TOKEN']) {
    info('Add the bot to your server and start chatting');
  }

  log(`Dashboard:  http://localhost:18790`);
  log(`Customize:  Edit workspace/IDENTITY.md and workspace/SOUL.md`);
  log(`Logs:       docker compose logs -f`);

  if (!shouldStart) {
    console.log('');
    log('To start your bot:');
    info('docker compose up -d');
  }

  console.log('');

  closeTtyReadline();
}
