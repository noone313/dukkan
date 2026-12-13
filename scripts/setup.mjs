import { existsSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (cmd, args, opts = {}) => {
  console.log(`\n▶ ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { stdio: 'inherit', cwd: root, shell: process.platform === 'win32', ...opts });
  if (res.status !== 0) {
    console.error(`\n✖ Command failed: ${cmd} ${args.join(' ')}`);
    process.exit(res.status ?? 1);
  }
};

// 1. .env
const envPath = join(root, '.env');
if (!existsSync(envPath)) {
  copyFileSync(join(root, '.env.example'), envPath);
  console.log('✔ Created .env from .env.example');
} else {
  console.log('✔ .env already exists — leaving it untouched');
}

// 2. Install dependencies
run('pnpm', ['install']);

// 3. Docker services
const docker = spawnSync('docker', ['info'], { stdio: 'ignore', shell: process.platform === 'win32' });
if (docker.status !== 0) {
  console.error('\n✖ Docker daemon is not running. Start Docker Desktop and re-run `pnpm setup`.');
  process.exit(1);
}
run('docker', ['compose', 'up', '-d', '--wait']);

// 4. Migrations (generate if missing) + seed
if (!existsSync(join(root, 'packages/db/migrations'))) {
  run('pnpm', ['--filter', '@dukkan/db', 'generate']);
}
run('pnpm', ['--filter', '@dukkan/db', 'migrate']);
run('pnpm', ['--filter', '@dukkan/db', 'seed']);

console.log('\n✅ Setup complete.');
console.log('   Run `pnpm dev` → web http://localhost:3000  api http://localhost:4000/api/docs');
console.log('   Mailpit UI: http://localhost:8025   S3 (SeaweedFS): http://localhost:8333');
