#!/usr/bin/env node

import { runInit } from './init.js';

const args = process.argv.slice(2);
const command = args[0] ?? 'init';

switch (command) {
  case 'init':
    runInit().catch((err) => {
      console.error('Error:', err.message ?? err);
      process.exit(1);
    });
    break;

  case '--help':
  case '-h':
    console.log(`
  Usage: keyoku-bot [command]

  Commands:
    init     Set up your Keyoku Bot (default)
    --help   Show this help message

  Examples:
    npx @keyoku/bot init
    npx @keyoku/bot
`);
    break;

  default:
    console.error(`Unknown command: ${command}`);
    console.error('Run "keyoku-bot --help" for usage');
    process.exit(1);
}
