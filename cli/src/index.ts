#!/usr/bin/env node

import { runInit } from './init.js';
import { runStatus, runSearch, runMemories, runWatcher } from './status.js';

const args = process.argv.slice(2);
const command = args[0] ?? 'init';

function run(fn: () => Promise<void>): void {
  fn().catch((err) => {
    console.error('Error:', err.message ?? err);
    process.exit(1);
  });
}

switch (command) {
  case 'init':
    run(runInit);
    break;

  case 'status':
    run(runStatus);
    break;

  case 'search':
    if (!args[1]) {
      console.error('Usage: keyoku-bot search <query> [entity_id]');
      process.exit(1);
    }
    run(() => runSearch(args[1], args[2]));
    break;

  case 'memories':
    run(() => runMemories(args[1]));
    break;

  case 'watcher':
    run(runWatcher);
    break;

  case '--help':
  case '-h':
    console.log(`
  Usage: keyoku-bot [command]

  Commands:
    init               Set up your Keyoku Bot (default)
    status             Check health, memory stats, and watcher
    search <query>     Test memory recall with a search query
    memories [entity]  List stored memories (default entity: "default")
    watcher            Watcher status and tick history
    --help             Show this help message

  Examples:
    npx @keyoku/bot init
    npx @keyoku/bot status
    npx @keyoku/bot search "what does the user like?"
    npx @keyoku/bot memories
    npx @keyoku/bot watcher
`);
    break;

  default:
    console.error(`Unknown command: ${command}`);
    console.error('Run "keyoku-bot --help" for usage');
    process.exit(1);
}
