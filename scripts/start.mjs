// Single-process launcher: runs the NestJS API and the Next.js server together.
// Used by the production image and by any plain Node host (recipe in DEPLOYMENT.md).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(join(root, '.env'));
} catch {
  /* env provided by the platform */
}

const apiEntry = process.env.API_ENTRY ?? join(root, 'apps/api/dist/main.js');
const webEntry = process.env.WEB_ENTRY ?? join(root, 'apps/web/.next/standalone/apps/web/server.js');

for (const entry of [apiEntry, webEntry]) {
  if (!existsSync(entry)) {
    console.error(`✖ missing build output: ${entry}\n  run: NEXT_STANDALONE=1 pnpm build`);
    process.exit(1);
  }
}

const env = {
  ...process.env,
  NODE_ENV: process.env.NODE_ENV ?? 'production',
  API_PORT: process.env.API_PORT ?? '4000',
  API_URL: process.env.API_URL ?? 'http://127.0.0.1:4000',
  PORT: process.env.PORT ?? '3000',
};

const children = [
  spawn(process.execPath, [apiEntry], { cwd: dirname(dirname(apiEntry)), env, stdio: 'inherit' }),
  spawn(process.execPath, [webEntry], { cwd: dirname(dirname(dirname(webEntry))), env, stdio: 'inherit' }),
];

let shuttingDown = false;
function shutdown(signal = 'SIGTERM') {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) child.kill(signal);
  setTimeout(() => process.exit(0), 3000).unref();
}

for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => shutdown(signal));
for (const child of children) {
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`✖ child process exited (${code}) — shutting down`);
      shutdown();
      setTimeout(() => process.exit(code ?? 1), 2500);
    }
  });
}

console.log(`▶ Dukkan running: web on :${env.PORT}, api on :${env.API_PORT}`);
