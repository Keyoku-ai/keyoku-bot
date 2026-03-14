/**
 * Interactive prompt helpers — zero dependencies, pure readline.
 * Ported from @keyoku/openclaw init.ts.
 */

import { createInterface } from 'node:readline';
import { c } from './constants.js';

let ttyRl: ReturnType<typeof createInterface> | null = null;

export function closeTtyReadline(): void {
  if (ttyRl) {
    ttyRl.close();
    ttyRl = null;
  }
}

export async function prompt(question: string): Promise<string> {
  if (!ttyRl) {
    ttyRl = createInterface({ input: process.stdin, output: process.stdout });
    ttyRl.on('close', () => { ttyRl = null; });
  }
  return new Promise((resolve) => {
    let resolved = false;
    const onClose = () => {
      if (!resolved) { resolved = true; resolve(''); }
    };
    ttyRl!.question(`  ${c.purple}?${c.reset} ${question} `, (answer) => {
      resolved = true;
      ttyRl?.removeListener('close', onClose);
      resolve(answer.trim());
    });
    ttyRl!.once('close', onClose);
  });
}

export async function promptSecret(question: string): Promise<string> {
  // For API keys — same as prompt but hints it's sensitive
  return prompt(question);
}

export interface ChoiceOption {
  label: string;
  value: string;
  desc?: string;
}

export async function choose(
  question: string,
  options: ChoiceOption[],
  defaultIndex = 0,
): Promise<string> {
  console.log('');
  for (let i = 0; i < options.length; i++) {
    const marker = i === defaultIndex ? `${c.indigo}${c.bold}` : c.gray;
    const tag = i === defaultIndex ? ` ${c.dim}(default)${c.reset}` : '';
    const desc = options[i].desc ? `  ${c.dim}${options[i].desc}${c.reset}` : '';
    console.log(`  ${marker}  ${i + 1}) ${options[i].label}${c.reset}${tag}${desc}`);
  }
  console.log('');

  const answer = await prompt(`${question} [${options.map((_, i) => i + 1).join('/')}]:`);
  const idx = parseInt(answer, 10) - 1;

  if (idx >= 0 && idx < options.length) {
    return options[idx].value;
  }
  return options[defaultIndex].value;
}

export async function confirm(question: string, defaultYes = true): Promise<boolean> {
  const hint = defaultYes ? 'Y/n' : 'y/N';
  const answer = (await prompt(`${question} [${hint}]:`)).toLowerCase();
  if (answer === '') return defaultYes;
  return answer.startsWith('y');
}

// Output helpers
let currentStep = 0;
let totalSteps = 12;

export function setTotalSteps(n: number): void {
  totalSteps = n;
}

export function stepHeader(label: string): void {
  currentStep++;
  const filled = Math.round((currentStep / totalSteps) * 20);
  const empty = 20 - filled;
  const bar = `${c.indigo}${'━'.repeat(filled)}${c.dim}${'━'.repeat(empty)}${c.reset}`;
  console.log('');
  console.log(
    `  ${bar}  ${c.indigo}${c.bold}${currentStep}/${totalSteps}${c.reset}`,
  );
  console.log(`  ${c.white}${c.bold}${label}${c.reset}`);
}

export function log(msg: string): void {
  console.log(`  ${c.gray}${msg}${c.reset}`);
}

export function success(msg: string): void {
  console.log(`  ${c.green}✔${c.reset} ${msg}`);
}

export function warn(msg: string): void {
  console.log(`  ${c.yellow}⚠${c.reset} ${msg}`);
}

export function info(msg: string): void {
  console.log(`  ${c.indigo}▸${c.reset} ${msg}`);
}

export function fail(msg: string): void {
  console.log(`  ${c.red}✖${c.reset} ${msg}`);
}
