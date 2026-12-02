/**
 * npm run dev — builds the site, serves it on http://localhost:8080/ and
 * rebuilds whenever src/, public/ or locales/ change (reload the browser
 * to see changes). Each rebuild runs in a fresh process so edited
 * TypeScript modules are always picked up.
 */
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { join } from 'node:path';
import { DIST, ROOT } from './lib/build';
import { serve } from './lib/server';

const port = Number(process.env.PORT ?? 8080);
const env = { ...process.env, SITE_URL: process.env.SITE_URL ?? `http://localhost:${port}/` };

let running = false;
let queued = false;

function rebuild(): void {
  if (running) {
    queued = true;
    return;
  }
  running = true;
  const child = spawn(process.execPath, ['--import', 'tsx', join(ROOT, 'scripts/build.ts'), '--dev'], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });
  child.on('exit', () => {
    running = false;
    if (queued) {
      queued = false;
      rebuild();
    }
  });
}

rebuild();
let timer: NodeJS.Timeout | undefined;
for (const dir of ['src', 'public', 'locales']) {
  watch(join(ROOT, dir), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  });
}
await serve({ root: DIST, port });
console.log(`Dev server: http://localhost:${port}/ (watching src/, public/, locales/)`);
