// Your own yard: read from yard.local.json, which `npm run setup` writes and git ignores.
// YARD_OFFICE, YARD_KEYCARD and YARD_CREW in the environment come first.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FILE = path.join(ROOT, 'yard.local.json');

export function settings(env = process.env, file = FILE) {
  let own = {};
  try { own = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) {
    if (err.code !== 'ENOENT') throw new Error(`${file} is not valid JSON: ${err.message}`, { cause: err });
  }
  return {
    office: env.YARD_OFFICE ?? own.office ?? 'https://therovingoffice.com',
    keycard: env.YARD_KEYCARD ?? own.keycard ?? null,
    crew: env.YARD_CREW ?? own.crew ?? [],
    worker: own.worker ?? 'agent-shipyard',
  };
}
