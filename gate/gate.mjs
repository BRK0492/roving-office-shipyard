// The gate between this page and the live office. It passes the office's activity through
// and nothing else: read requests, typing the passcode, and "somebody is watching".
// The office itself checks the passcode; the gate never sees, stores or needs one of its own.
//
// Settings, the same for the local yard and the one online:
//   office   where the live office is, e.g. https://therovingoffice.com
//   keycard  the office's address there, XXXX-XXXX; no other office can be reached
//   crew     the teams that are always in the yard: a list, or names with commas between them

const READ = new Set(['/api', '/api/stream', '/aop/v0/state', '/aop/v0/stream']);
const SEND = new Set(['/api/passcode', '/api/heartbeat']);
const PASS_ON = ['accept', 'content-type', 'last-event-id'];
const PASS_BACK = ['content-type', 'cache-control', 'retry-after'];

/** 'page', 'live', or null for anything this site does not have. */
export function kindOf(method, pathname, { keycard }) {
  const home = `/office/${keycard}`;
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  if (!keycard || (path !== home && !path.startsWith(`${home}/`))) return null;
  const rest = path.slice(home.length);
  if (method === 'GET' && READ.has(rest)) return 'live';
  if (method === 'POST' && SEND.has(rest)) return 'live';
  if ((method === 'GET' || method === 'HEAD') && !rest) return 'page';
  return null;
}

/** Send one allowed request on to the live office and hand back its answer. */
export async function passThrough(request, { office, keycard, crew, insecure = false }) {
  const url = new URL(request.url);
  // A page elsewhere may not use a visitor's unlocked browser to send things here.
  const from = request.headers.get('origin');
  if (request.method === 'POST' && from && new URL(from).host !== url.host) {
    return new Response('{"error":"not from here"}', { status: 403, headers: { 'content-type': 'application/json' } });
  }
  const headers = new Headers();
  for (const name of PASS_ON) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // The office's own "you are in" cookie; no other cookie leaves.
  const seal = (request.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`ro_${keycard}=`));
  if (seal) headers.set('cookie', seal);
  const res = await fetch(office + url.pathname.replace(/\/$/, '') + url.search, {
    method: request.method,
    headers,
    body: request.method === 'POST' ? await request.text() : undefined,
    redirect: 'manual',
    signal: request.signal,
  });
  const back = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  for (const name of PASS_BACK) {
    const value = res.headers.get(name);
    if (value) back.set(name, value);
  }
  for (const cookie of res.headers.getSetCookie()) {
    // On this Mac the page is plain http, where a Secure cookie would be thrown away.
    back.append('set-cookie', insecure ? cookie.replace(/;\s*Secure/i, '') : cookie);
  }
  // Whoever is let in also gets the names of the fixed crew.
  const names = (Array.isArray(crew) ? crew : String(crew ?? '').split(',')).map((n) => String(n).trim()).filter(Boolean);
  if (names.length && res.status === 200 && /\/api(\/passcode)?\/?$/.test(url.pathname)) {
    const text = await res.text();
    try {
      return Response.json({ ...JSON.parse(text), crew: names }, { status: 200, headers: back });
    } catch {
      return new Response(text, { status: 200, headers: back });
    }
  }
  return new Response(res.body, { status: res.status, headers: back });
}
