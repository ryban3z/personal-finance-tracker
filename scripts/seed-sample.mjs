/**
 * Copy data/sample/ → data/, overwriting existing files.
 * Use this to demo the dashboard without setting up your own data.
 */
import { existsSync, mkdirSync, cpSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const src = join(root, 'data', 'sample');
const dst = join(root, 'data');

if (!existsSync(src)) {
  console.error(`No sample data at ${src}`);
  process.exit(1);
}

for (const entry of readdirSync(src, { withFileTypes: true })) {
  if (entry.name === 'sample') continue;
  const from = join(src, entry.name);
  const to = join(dst, entry.name);
  cpSync(from, to, { recursive: true, force: true });
  console.log(`✓ ${entry.name}`);
}

if (!existsSync(join(dst, 'snapshots'))) mkdirSync(join(dst, 'snapshots'), { recursive: true });

console.log('\nSample data installed. Restart `npm run dev` (or just refresh the dashboard).');
