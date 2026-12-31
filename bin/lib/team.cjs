// Added in this fork: which team a session belongs to, where the office is when it is
// not this machine's own, and what is left out before anything goes to another machine.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const tidy = (name) => String(name ?? '').replace(/[^\p{L}\p{N}& ]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || null;
const read = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } };

/**
 * The team's name, from the first of these that has one:
 *   ROVING_OFFICE_TEAM in the environment,
 *   a .roving-office-team file in the working folder or a folder above it,
 *   ~/.roving-office/team-name.
 */
function teamName(cwd, { env = process.env, home = os.homedir() } = {}) {
  const named = tidy(env.ROVING_OFFICE_TEAM);
  if (named) return named;
  for (let dir = cwd ? path.resolve(cwd) : null; dir; dir = path.dirname(dir)) {
    const found = tidy(read(path.join(dir, '.roving-office-team')));
    if (found) return found;
    if (dir === path.dirname(dir)) break;
  }
  return tidy(read(path.join(home, '.roving-office', 'team-name')));
}

/**
 * An office named by a file of your own, as { "url": "...", "token": "..." }. For machines
 * that come and go, such as cloud sessions that share a folder. Null: use this machine's own.
 */
function sharedEndpoint(env = process.env) {
  if (!env.ROVING_OFFICE_ENDPOINT_FILE) return null;
  try {
    const { url, token } = JSON.parse(fs.readFileSync(env.ROVING_OFFICE_ENDPOINT_FILE, 'utf8'));
    return url && token ? { url, token } : null;
  } catch { return null; }
}

/** Off with ROVING_OFFICE_DETAILS=on; never needed for an office on this machine. */
const minimal = (endpoint, env = process.env) => Boolean(endpoint?.remote) && env.ROVING_OFFICE_DETAILS !== 'on';

const SESSION = ['id', 'parent_id', 'kind', 'actor', 'agent_type'];
const PAYLOAD = [
  'turn_id', 'trigger', 'status', 'duration_ms', 'tool_call_id', 'tool_class', 'step_id',
  'reason', 'source', 'capabilities',
];
const pick = (from, names) => Object.fromEntries(names.filter((n) => from?.[n] !== undefined).map((n) => [n, from[n]]));

/**
 * Keep what moves the workers and nothing else: no prompts, titles, answers, file names,
 * commands, folders or repositories. A list of what may go, so a field that a later
 * version adds stays here until somebody puts it on the list.
 */
function minimise({ aop, id, ts, seq, type, harness, session, payload }) {
  const kept = pick(payload, PAYLOAD);
  if (payload?.tool_name) kept.tool_name = payload.tool_class ?? 'tool';
  if (payload?.title) kept.title = 'Working';
  return {
    aop, id, ts, seq, type, harness,
    session: pick(session, SESSION),
    payload: kept,
    project: { id: 'teams', name: 'Teams' },
  };
}

module.exports = { teamName, sharedEndpoint, minimal, minimise };
