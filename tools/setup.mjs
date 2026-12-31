// Sets up a yard of your own: npm run setup
//
//   npm run setup                                  a new office on therovingoffice.com
//   npm run setup -- --office http://localhost:8080   a new office on your own server
//   npm run setup -- --crew "Design, Backend, Tests"  the teams that are always in the yard
//   npm run setup -- --passcode                    put a passcode on it, or change it
//
// The write token goes into ~/.roving-office/endpoint.json, readable by you alone, and is
// never printed. The passcode is typed by you in a terminal and stored nowhere here.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FILE, ROOT } from '../gate/settings.mjs';

const ENDPOINT = path.join(os.homedir(), '.roving-office', 'endpoint.json');
const args = process.argv.slice(2);
const has = (name) => args.includes(name);
const value = (name) => (has(name) ? args[args.indexOf(name) + 1] : undefined);
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const stop = (text) => { console.error(text); process.exit(1); };

/** Ask for something without showing it on the screen. */
function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    let typed = '';
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();
    const onData = (text) => {
      for (const key of text) {
        if (key === '\u0003') { stdout.write('\n'); process.exit(130); }
        if (key === '\r' || key === '\n') {
          stdin.off('data', onData);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write('\n');
          resolve(typed.trim());
          return;
        }
        if (key === '\u007f' || key === '\b') typed = typed.slice(0, -1);
        else if (key >= ' ') typed += key;
      }
    };
    stdin.on('data', onData);
  });
}

async function setPasscode({ office, keycard }) {
  const endpoint = readJson(ENDPOINT);
  if (endpoint?.keycard !== keycard || !endpoint.token) stop('This computer does not hold the write token of your office.');
  const passcode = await askHidden('Choose a passcode (4 to 64 characters, not shown): ');
  if (await askHidden('Once more: ') !== passcode) stop('Those were not the same. Nothing was changed.');
  const res = await fetch(`${office}/office/${keycard}/api/passcode`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-roving-office-token': endpoint.token },
    body: JSON.stringify({ passcode }),
  });
  if (!res.ok) stop(`The office refused it: ${(await res.json().catch(() => null))?.error ?? `HTTP ${res.status}`}`);
  console.log('Passcode set. Only people who have it can open your yard.');
}

const crew = value('--crew')?.split(',').map((n) => n.trim()).filter(Boolean);
let yard = readJson(FILE);

if (!yard?.keycard) {
  const office = new URL(value('--office') ?? 'https://therovingoffice.com').origin;
  const present = readJson(ENDPOINT);
  if (present?.url && !has('--replace')) {
    stop(`This computer already feeds an office (${present.host ?? 'see ~/.roving-office/endpoint.json'}).\n`
      + 'Its write token exists only in that file. To open a new office and lose it, add --replace.');
  }
  const run = spawnSync(process.execPath, [
    path.join(ROOT, 'bin/aop-connect.cjs'), office, '--sources', 'claude-code',
  ], { stdio: ['ignore', 'ignore', 'inherit'] });
  const made = readJson(ENDPOINT);
  if (run.status !== 0 || !made?.keycard) stop('No office was made.');
  yard = { office, keycard: made.keycard, crew: [], worker: 'agent-shipyard' };
  console.log(`Your office: ${made.keycard} on ${office}`);
}
if (crew) yard.crew = crew;
fs.writeFileSync(FILE, `${JSON.stringify(yard, null, 2)}\n`);
console.log(`Settings are in ${path.basename(FILE)}${yard.crew.length ? `; crew: ${yard.crew.join(', ')}` : ''}.`);

if (has('--passcode')) {
  if (!process.stdin.isTTY) stop('Run this yourself in a terminal: npm run setup -- --passcode');
  await setPasscode(yard);
} else {
  console.log('Next, in a terminal of your own: npm run setup -- --passcode');
}
