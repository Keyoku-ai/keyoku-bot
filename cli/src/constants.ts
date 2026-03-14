// ANSI colors — indigo/purple brand palette (matches keyoku init)
export const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  indigo: '\x1b[38;2;99;102;241m',
  purple: '\x1b[38;2;167;139;250m',
  lilac: '\x1b[38;2;196;181;253m',
  green: '\x1b[38;2;34;197;94m',
  yellow: '\x1b[38;2;250;204;21m',
  red: '\x1b[38;2;239;68;68m',
  gray: '\x1b[38;2;148;163;184m',
  white: '\x1b[38;2;241;245;249m',
  cyan: '\x1b[38;2;34;211;238m',
};

export const BANNER = `
${c.indigo}${c.bold}  █  █  █▀▀  █   █  █▀▀█  █  █  █  █${c.reset}
${c.purple}${c.bold}  █▄▀   █▀▀   █ █   █  █  █▀▄   █  █${c.reset}
${c.lilac}${c.bold}  █  █  █▄▄    █    █▄▄█  █  █  █▄▄█${c.reset}  ${c.dim}bot${c.reset}
`;

export interface ModelOption {
  label: string;
  value: string;
  desc?: string;
}

export const BOT_PROVIDERS = [
  { label: 'OpenAI (API key)', value: 'openai', keyEnv: 'OPENAI_API_KEY', keyPrefix: 'sk-' },
  { label: 'OpenAI (ChatGPT subscription)', value: 'openai-codex', keyEnv: '', keyPrefix: '' },
  { label: 'Anthropic', value: 'anthropic', keyEnv: 'ANTHROPIC_API_KEY', keyPrefix: 'sk-ant-' },
  { label: 'Google Gemini', value: 'gemini', keyEnv: 'GEMINI_API_KEY', keyPrefix: 'AIza' },
] as const;

export const BOT_MODELS: Record<string, ModelOption[]> = {
  openai: [
    { label: 'GPT-5.4', value: 'openai/gpt-5.4', desc: 'Most capable OpenAI model' },
    { label: 'GPT-5 Mini', value: 'openai/gpt-5-mini', desc: 'Fast, affordable' },
    { label: 'GPT-4.1 Mini', value: 'openai/gpt-4.1-mini', desc: 'Legacy, cheapest' },
  ],
  'openai-codex': [
    { label: 'GPT-5.4', value: 'openai-codex/gpt-5.4', desc: 'Most capable' },
    { label: 'GPT-5.3 Codex', value: 'openai-codex/gpt-5.3-codex', desc: 'Best for agentic coding' },
  ],
  anthropic: [
    { label: 'Claude Sonnet 4.6', value: 'anthropic/claude-sonnet-4-6', desc: 'Fast, highly capable' },
    { label: 'Claude Opus 4.6', value: 'anthropic/claude-opus-4-6', desc: 'Most capable Anthropic model' },
    { label: 'Claude Haiku 4.5', value: 'anthropic/claude-haiku-4-5', desc: 'Cheapest' },
  ],
  gemini: [
    { label: 'Gemini 2.5 Flash', value: 'gemini/gemini-2.5-flash', desc: 'Fast, affordable' },
    { label: 'Gemini 3.1 Pro', value: 'gemini/gemini-3.1-pro-preview', desc: 'Most capable Gemini model' },
    { label: 'Gemini 3.1 Flash Lite', value: 'gemini/gemini-3.1-flash-lite-preview', desc: 'Cheapest' },
  ],
};

export const EXTRACTION_MODELS: Record<string, ModelOption[]> = {
  gemini: [
    { label: 'Gemini 3.1 Flash Lite', value: 'gemini-3.1-flash-lite-preview', desc: 'Cheapest (recommended)' },
    { label: 'Gemini 2.5 Flash', value: 'gemini-2.5-flash', desc: 'More capable' },
  ],
  openai: [
    { label: 'GPT-5 Mini', value: 'gpt-5-mini', desc: 'Fast, affordable' },
    { label: 'GPT-4.1 Mini', value: 'gpt-4.1-mini', desc: 'Legacy, cheapest' },
  ],
  anthropic: [
    { label: 'Claude Haiku 4.5', value: 'claude-haiku-4-5-20251001', desc: 'Fast, cheapest' },
  ],
};

export const EMBEDDING_PROVIDERS = [
  { label: 'Google Gemini', value: 'gemini', model: 'gemini-embedding-001', keyEnv: 'GEMINI_API_KEY', desc: 'Free tier available' },
  { label: 'OpenAI', value: 'openai', model: 'text-embedding-3-small', keyEnv: 'OPENAI_API_KEY', desc: 'High quality' },
];

export const CHANNELS = [
  { label: 'Telegram', value: 'telegram', desc: 'Most popular for bots' },
  { label: 'Discord', value: 'discord', desc: 'Great for communities' },
  { label: 'None (API only)', value: 'none', desc: 'Set up channels later' },
];
