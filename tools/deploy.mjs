// Puts the shipyard online on your own Cloudflare account: npm run yard:deploy
// `-- --dry-run` prepares .output/ and stops there. The free Cloudflare plan is enough.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from '../gate/build.mjs';
import { ROOT, settings } from '../gate/settings.mjs';

const yard = settings();
if (!yard.keycard) {
  console.error('No office yet. Run: npm run setup');
  process.exit(1);
}
if (/^https?:\/\/(localhost|127\.|\[::1\])/.test(yard.office)) {
  console.error(`Your office is on this computer (${yard.office}), so a page online cannot reach it.`);
  process.exit(1);
}
const out = path.join(ROOT, '.output');
const count = build(path.join(out, 'site'));
const config = path.join(out, 'wrangler.json');
fs.writeFileSync(config, `${JSON.stringify({
  name: yard.worker,
  main: '../gate/worker.mjs',
  compatibility_date: '2026-12-01',
  workers_dev: true,
  preview_urls: false,
  send_metrics: false,
  vars: { YARD_OFFICE: yard.office, YARD_KEYCARD: yard.keycard, YARD_CREW: yard.crew },
  assets: { directory: './site', binding: 'ASSETS', run_worker_first: ['/office/*'] },
}, null, 2)}\n`);
console.log(`${count} files ready in .output/site`);
const args = ['--yes', 'wrangler@4', 'deploy', '--config', config];
if (process.argv.includes('--dry-run')) args.push('--dry-run');
const run = spawnSync('npx', args, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
if (run.status === 0 && !process.argv.includes('--dry-run')) {
  console.log(`\nOpen the address above with /office/${yard.keycard} behind it.`);
}
process.exit(run.status ?? 1);
