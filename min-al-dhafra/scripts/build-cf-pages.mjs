import { existsSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const apiDir = path.resolve('src/app/api');
const stashDir = path.resolve('.cf-api-stash');
const nextDir = path.resolve('.next');

// Next.js static export (`output: 'export'`) rejects dynamic App Router API routes.
// Temporarily stash `src/app/api` during the Pages build because `functions/api/*`
// serves those exact routes on Cloudflare Pages (.pages.dev).
if (existsSync(stashDir) && !existsSync(apiDir)) {
  renameSync(stashDir, apiDir);
}

let stashed = false;
let buildStatus = 1;

try {
  if (existsSync(apiDir)) {
    renameSync(apiDir, stashDir);
    stashed = true;
  }

  rmSync(nextDir, { recursive: true, force: true });

  const result = spawnSync('npx', ['next', 'build'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      CF_PAGES_STATIC: '1',
    },
  });

  if (result.error) {
    throw result.error;
  }

  buildStatus = result.status ?? 1;
} finally {
  if (stashed && existsSync(stashDir) && !existsSync(apiDir)) {
    renameSync(stashDir, apiDir);
  }
}

process.exit(buildStatus);
