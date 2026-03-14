/**
 * Keyoku Bot diagnostic commands — health, stats, watcher, search, memories.
 *
 * Reads .env for auth token and docker-compose.yml for the host port mapping.
 * The keyoku engine runs inside Docker on an internal port; docker-compose
 * maps it to a host port. The CLI resolves that host port automatically.
 */

import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { c } from './constants.js';

// ── Helpers ──

function findProjectRoot(): string {
  let dir = process.cwd();
  while (true) {
    if (existsSync(join(dir, 'docker-compose.yml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

function loadEnv(): Record<string, string> {
  const envPath = join(findProjectRoot(), '.env');
  if (!existsSync(envPath)) {
    console.error(`  ${c.red}✖${c.reset} No .env found. Run "keyoku-bot init" first.`);
    process.exit(1);
  }
  const env: Record<string, string> = {};
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) env[trimmed.slice(0, eq)] = trimmed.slice(eq + 1);
  }
  return env;
}

/**
 * Resolve the host port for keyoku engine.
 * Uses `docker compose port` to ask Docker for the actual mapped port.
 * This works regardless of whether the port is fixed or ephemeral.
 */
function resolveKeyokuHostPort(): string {
  const root = findProjectRoot();
  const env = loadEnv();
  const containerPort = env['KEYOKU_PORT'] || '18900';

  try {
    const output = execSync(`docker compose port keyoku-bot ${containerPort}`, {
      cwd: root,
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf-8',
    }).trim();
    // Output is like "0.0.0.0:49321" or "[::]:49321"
    const colonIdx = output.lastIndexOf(':');
    if (colonIdx >= 0) return output.slice(colonIdx + 1);
  } catch {
    // Container not running or docker compose not available
  }

  // Fallback: try reading a fixed mapping from docker-compose.yml
  const composePath = join(root, 'docker-compose.yml');
  if (existsSync(composePath)) {
    const compose = readFileSync(composePath, 'utf-8');
    const portRegex = new RegExp(`"(\\d+):${containerPort}"`);
    const match = compose.match(portRegex);
    if (match) return match[1];
  }

  return containerPort;
}

async function keyokuFetch(path: string, opts?: { method?: string; body?: unknown }): Promise<unknown> {
  const env = loadEnv();
  const port = resolveKeyokuHostPort();
  const token = env['KEYOKU_SESSION_TOKEN'] || '';
  const url = `http://localhost:${port}${path}`;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, {
    method: opts?.method ?? 'GET',
    headers,
    body: opts?.body ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}${text ? `: ${text}` : ''}`);
  }
  return res.json();
}

function label(text: string): string {
  return `${c.gray}${text}${c.reset}`;
}

function val(text: string | number | boolean): string {
  return `${c.white}${c.bold}${text}${c.reset}`;
}

function ok(text: string): string {
  return `${c.green}${text}${c.reset}`;
}

function bad(text: string): string {
  return `${c.red}${text}${c.reset}`;
}

// ── Commands ──

export async function runStatus(): Promise<void> {
  console.log('');
  console.log(`  ${c.indigo}${c.bold}Keyoku Bot Status${c.reset}`);
  console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);

  // Health
  try {
    const port = resolveKeyokuHostPort();
    const res = await fetch(`http://localhost:${port}/api/v1/health`);
    if (res.ok) {
      console.log(`  ${ok('✔')} Engine        ${ok('running')}`);
    } else {
      console.log(`  ${bad('✖')} Engine        ${bad('unhealthy')}`);
    }
  } catch {
    console.log(`  ${bad('✖')} Engine        ${bad('not reachable')}`);
    console.log(`  ${c.gray}  Is the container running? Try: docker compose up -d${c.reset}`);
    console.log('');
    return;
  }

  // Stats
  try {
    const stats = (await keyokuFetch('/api/v1/stats')) as Record<string, unknown>;
    const total = stats['total_memories'] ?? '?';
    const active = stats['active_memories'] ?? '?';
    const entities = stats['entity_count'] ?? '?';
    console.log(`  ${ok('✔')} Memories      ${val(String(total))} ${label('total,')} ${val(String(active))} ${label('active across')} ${val(String(entities))} ${label('entities')}`);
  } catch {
    console.log(`  ${c.yellow}⚠${c.reset} Stats         ${c.dim}unavailable${c.reset}`);
  }

  // Watcher
  try {
    const watcher = (await keyokuFetch('/api/v1/watcher/status')) as Record<string, unknown>;
    const running = watcher['running'] ?? false;
    const entities = (watcher['entities'] ?? []) as string[];
    if (running) {
      const nextTick = watcher['next_tick_at'] ?? '';
      const interval = watcher['current_interval_ms'] ?? '?';
      console.log(`  ${ok('✔')} Watcher       ${ok('active')} ${label('watching')} ${val(String(entities.length))} ${label('entities')} ${c.dim}(${entities.join(', ')})${c.reset}`);
      if (nextTick) {
        const nextDate = new Date(String(nextTick));
        const diffSec = Math.max(0, Math.round((nextDate.getTime() - Date.now()) / 1000));
        console.log(`  ${label('  next tick:')} ${val(`${diffSec}s`)} ${label(`(interval: ${interval}ms)`)}`);
      }
    } else {
      console.log(`  ${bad('✖')} Watcher       ${bad('stopped')}`);
    }
  } catch {
    console.log(`  ${c.yellow}⚠${c.reset} Watcher       ${c.dim}unavailable${c.reset}`);
  }

  // Config summary
  const env = loadEnv();
  console.log('');
  console.log(`  ${c.indigo}${c.bold}Config${c.reset}`);
  console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);
  console.log(`  ${label('Bot model:')}     ${val(env['BOT_MODEL'] || '?')}`);
  console.log(`  ${label('Extraction:')}    ${val(env['KEYOKU_EXTRACTION_PROVIDER'] || '?')}/${val(env['KEYOKU_EXTRACTION_MODEL'] || '?')}`);
  console.log(`  ${label('Embeddings:')}    ${val(env['KEYOKU_EMBEDDING_PROVIDER'] || '?')}/${val(env['KEYOKU_EMBEDDING_MODEL'] || '?')}`);
  console.log(`  ${label('Channel:')}       ${val(env['BOT_CHANNEL'] || 'api-only')}`);
  console.log(`  ${label('Dashboard:')}     ${val('http://localhost:18790')}`);
  console.log('');
}

export async function runSearch(query: string, entityId = 'default'): Promise<void> {
  console.log('');
  console.log(`  ${c.indigo}${c.bold}Search: "${query}"${c.reset} ${label(`(entity: ${entityId})`)}`);
  console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);

  try {
    const raw = await keyokuFetch('/api/v1/search', {
      method: 'POST',
      body: { entity_id: entityId, query, limit: 10 },
    });

    // API returns a bare array
    const memories = (Array.isArray(raw) ? raw : (raw as Record<string, unknown>)['results'] ?? []) as Array<Record<string, unknown>>;
    if (memories.length === 0) {
      console.log(`  ${c.dim}No memories found.${c.reset}`);
    } else {
      for (const mem of memories) {
        const score = typeof mem['score'] === 'number' ? mem['score'].toFixed(3) : '?';
        const type = mem['type'] ?? '';
        const content = String(mem['content'] ?? '').slice(0, 120);
        console.log(`  ${c.indigo}${score}${c.reset}  ${c.dim}[${type}]${c.reset}  ${content}`);
      }
    }
  } catch (err) {
    console.error(`  ${bad('✖')} Search failed: ${(err as Error).message}`);
  }
  console.log('');
}

export async function runMemories(entityId = 'default'): Promise<void> {
  console.log('');
  console.log(`  ${c.indigo}${c.bold}Memories${c.reset} ${label(`(entity: ${entityId})`)}`);
  console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);

  try {
    const raw = await keyokuFetch(`/api/v1/memories?entity_id=${encodeURIComponent(entityId)}`);

    // API returns a bare array
    const memories = (Array.isArray(raw) ? raw : (raw as Record<string, unknown>)['memories'] ?? []) as Array<Record<string, unknown>>;

    if (memories.length === 0) {
      console.log(`  ${c.dim}No memories stored yet.${c.reset}`);
    } else {
      console.log(`  ${val(String(memories.length))} ${label('memories found')}`);
      console.log('');
      for (const mem of memories.slice(0, 20)) {
        const type = String(mem['type'] ?? '').padEnd(12);
        const importance = typeof mem['importance'] === 'number' ? mem['importance'].toFixed(1) : '?';
        const content = String(mem['content'] ?? '').slice(0, 100);
        const id = String(mem['id'] ?? '').slice(0, 8);
        console.log(`  ${c.dim}${id}${c.reset}  ${c.purple}${type}${c.reset}  ${c.dim}imp:${importance}${c.reset}  ${content}`);
      }
      if (memories.length > 20) {
        console.log(`  ${c.dim}... and ${memories.length - 20} more${c.reset}`);
      }
    }
  } catch (err) {
    console.error(`  ${bad('✖')} Failed: ${(err as Error).message}`);
  }
  console.log('');
}

export async function runWatcher(): Promise<void> {
  console.log('');
  console.log(`  ${c.indigo}${c.bold}Watcher Details${c.reset}`);
  console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);

  try {
    const w = (await keyokuFetch('/api/v1/watcher/status')) as Record<string, unknown>;
    console.log(`  ${label('Running:')}      ${w['running'] ? ok('yes') : bad('no')}`);
    console.log(`  ${label('Adaptive:')}     ${val(String(w['adaptive'] ?? false))}`);
    console.log(`  ${label('Entities:')}     ${val(JSON.stringify(w['entities'] ?? []))}`);
    console.log(`  ${label('Interval:')}     ${val(String(w['current_interval_ms'] ?? '?'))}ms ${label(`(base: ${w['base_interval_ms'] ?? '?'}ms)`)}`);
    if (w['next_tick_at']) {
      const nextDate = new Date(String(w['next_tick_at']));
      const diffSec = Math.max(0, Math.round((nextDate.getTime() - Date.now()) / 1000));
      console.log(`  ${label('Next tick:')}    ${val(`in ${diffSec}s`)} ${c.dim}(${String(w['next_tick_at'])})${c.reset}`);
    }
    console.log(`  ${label('Last decision:')} ${val(String(w['last_decision'] ?? 'none'))}`);
    // Factors breakdown
    const factors = w['factors'] as Record<string, unknown> | undefined;
    if (factors) {
      console.log('');
      console.log(`  ${c.indigo}${c.bold}Adaptive Factors${c.reset}`);
      console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);
      console.log(`  ${label('Time period:')}   ${val(String(factors['time_period'] ?? '?'))} ${label(`(×${factors['time_period_mult'] ?? '?'})`)}`);
      console.log(`  ${label('Activity:')}      ${label(`×${factors['recent_act_mult'] ?? '?'}`)}`);
      console.log(`  ${label('Signals:')}       ${val(String(factors['signal_count'] ?? 0))} ${label(`(×${factors['signal_mult'] ?? '?'})`)}`);
      console.log(`  ${label('Velocity:')}      ${factors['velocity_high'] ? ok('high') : c.dim + 'normal' + c.reset} ${label(`(×${factors['velocity_mult'] ?? '?'})`)}`);
    }
  } catch (err) {
    console.error(`  ${bad('✖')} Watcher status failed: ${(err as Error).message}`);
    console.log('');
    return;
  }

  // Tick history
  try {
    const history = (await keyokuFetch('/api/v1/watcher/history')) as Record<string, unknown>;
    const ticks = (history['ticks'] ?? history['history'] ?? []) as Array<Record<string, unknown>>;
    if (ticks.length > 0) {
      console.log('');
      console.log(`  ${c.indigo}${c.bold}Recent Ticks${c.reset}`);
      console.log(`  ${c.indigo}${'─'.repeat(40)}${c.reset}`);
      for (const tick of ticks.slice(-10)) {
        const time = String(tick['timestamp'] ?? tick['time'] ?? '?');
        const action = tick['action_needed'] ?? tick['actionNeeded'] ?? false;
        const marker = action ? `${c.yellow}▸${c.reset}` : `${c.dim}·${c.reset}`;
        console.log(`  ${marker} ${c.dim}${time}${c.reset}  action_needed: ${action ? ok('yes') : c.dim + 'no' + c.reset}`);
      }
    }
  } catch {
    // history endpoint may not exist in all versions
  }
  console.log('');
}
