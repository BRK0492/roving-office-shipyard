// What this fork adds: the gate, the settings, the fixed crew, team names and "Checkup".
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { kindOf, passThrough } from '../gate/gate.mjs';
import { modules } from '../gate/build.mjs';
import { ROOT, settings } from '../gate/settings.mjs';
import { crewKey, crewList } from '../src/shipyard/crew.js';
import { createAopReducer, SESSION_TTL_MS } from '../src/data/aop-reducer.js';

const team = createRequire(import.meta.url)('../bin/lib/team.cjs');
const keycard = 'ABCD-1234';

test('the gate knows one office, and only what watching it takes', () => {
  const kind = (method, rest, card = keycard) => kindOf(method, `/office/${card}${rest}`, { keycard });
  assert.equal(kind('GET', ''), 'page');
  assert.equal(kind('GET', '/api/stream'), 'live');
  assert.equal(kind('POST', '/api/passcode'), 'live');
  assert.equal(kind('POST', '/aop/v0/events'), null);
  assert.equal(kind('DELETE', '/api'), null);
  assert.equal(kind('PATCH', '/api/scenes/x'), null);
  assert.equal(kind('GET', '/api', 'WXYZ-9999'), null);
  assert.equal(kindOf('GET', '/office/null', { keycard: null }), null);
});

test('the crew is named only to somebody who is let in, and no other cookie or header leaves', async (t) => {
  let open = false;
  let seen;
  const server = http.createServer((req, res) => {
    seen = req.headers;
    res.writeHead(open ? 200 : 401, { 'content-type': 'application/json' }).end('{"keycard":"ABCD-1234"}');
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(() => server.close());
  const yard = { office: `http://127.0.0.1:${server.address().port}`, keycard, crew: 'Design, Backend' };
  const ask = () => passThrough(new Request(`http://yard.test/office/${keycard}/api`, {
    headers: { cookie: `other=1; ro_${keycard}=seal`, 'x-roving-office-token': 'secret' },
  }), yard);
  assert.doesNotMatch(await (await ask()).text(), /Design/);
  assert.equal(seen.cookie, `ro_${keycard}=seal`);
  assert.equal(seen['x-roving-office-token'], undefined);
  open = true;
  assert.deepEqual((await (await ask()).json()).crew, ['Design', 'Backend']);
});

test('a page elsewhere cannot post through the gate', async () => {
  const res = await passThrough(new Request(`http://yard.test/office/${keycard}/api/heartbeat`, {
    method: 'POST', body: '{}', headers: { origin: 'http://elsewhere.test' },
  }), { office: 'http://127.0.0.1:1', keycard });
  assert.equal(res.status, 403);
});

test('there is no office until somebody sets one up', () => {
  const none = path.join(os.tmpdir(), 'no-such-yard.json');
  assert.equal(settings({}, none).keycard, null);
  assert.equal(settings({ YARD_KEYCARD: keycard }, none).keycard, keycard);
});

test('every file the page imports is in the repository', () => {
  const files = modules();
  assert.ok(files.size > 50);
  for (const file of files) {
    for (const [, name] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/from\s*['"](\.[^'"]+)['"]/g)) {
      assert.ok(fs.existsSync(path.join(ROOT, path.dirname(file), name)), `${file} imports ${name}`);
    }
  }
});

test('one team, however it is spelled', () => {
  assert.equal(crewKey('Performance & Release'), crewKey('performance release team'));
  assert.deepEqual(crewList(['Design', 'design team', '', ' Backend ']), ['Design', 'Backend']);
});

test('a team name comes from the environment, the folder, or the machine, in that order', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'yard-home-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const cwd = path.join(home, 'work', 'deep');
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(path.join(home, '.roving-office'));
  assert.equal(team.teamName(cwd, { env: {}, home }), null);
  fs.writeFileSync(path.join(home, '.roving-office', 'team-name'), 'Machine\n');
  assert.equal(team.teamName(cwd, { env: {}, home }), 'Machine');
  fs.writeFileSync(path.join(home, 'work', '.roving-office-team'), 'Design & Tests');
  assert.equal(team.teamName(cwd, { env: {}, home }), 'Design & Tests');
  assert.equal(team.teamName(cwd, { env: { ROVING_OFFICE_TEAM: 'Release' }, home }), 'Release');
});

test('an office elsewhere is told what moves the workers and nothing more', () => {
  assert.equal(team.minimal({ remote: true }, {}), true);
  assert.equal(team.minimal({ remote: false }, {}), false);
  assert.equal(team.minimal({ remote: true }, { ROVING_OFFICE_DETAILS: 'on' }), false);
  const sent = team.minimise({
    aop: '0.2', id: '1', ts: 't', type: 'tool.start', harness: { name: 'claude-code' },
    session: { id: 's', kind: 'main', actor: 'Design', cwd: '/SECRET' },
    payload: {
      tool_name: 'Bash', tool_class: 'shell', tool_call_id: 'c', title: 'SECRET', target: 'SECRET',
      command: 'SECRET', summary: 'SECRET', anything_new: 'SECRET',
    },
    project: { id: 'SECRET', repo: 'SECRET' },
    ext: { note: 'SECRET' },
  });
  assert.doesNotMatch(JSON.stringify(sent), /SECRET|Bash/);
  assert.equal(sent.payload.tool_class, 'shell');
});

test('while helpers check the work, their own team does the checkup', () => {
  let at = 1000;
  let n = 0;
  const out = [];
  const reducer = createAopReducer({
    harness: 'claude-code', emit: (e) => out.push(e), now: () => at, schedule: () => 0, cancel() {},
  });
  const send = (type, session) => {
    n += 1;
    reducer.reduce({ id: `e${n}`, type, harness: { name: 'claude-code' }, session, payload: {} });
  };
  const helper = (id, agentType) => ({ id, parent_id: 'S', kind: 'subagent', agent_type: agentType });
  const checkups = () => out.filter((e) => e.type === 'checkup').map((e) => e.on);
  send('session.start', { id: 'S', actor: 'Design' });
  send('session.start', helper('a'));
  send('session.start', helper('b'));
  send('session.end', helper('a'));
  assert.deepEqual(checkups(), [true], 'one checkup, however many helpers');
  send('session.end', helper('b'));
  assert.deepEqual(checkups(), [true, false]);
  send('session.start', helper('c', 'Explore'));
  assert.equal(checkups().length, 2, 'a helper that only searches is no checkup');
  send('session.start', helper('d'));
  at += SESSION_TTL_MS + 1;
  reducer.reap();
  assert.equal(checkups().at(-1), false, 'a helper that never said goodbye does not check for ever');
  assert.equal(out.filter((e) => e.type === 'spawn').length, 1, 'helpers are not drawn');
});
