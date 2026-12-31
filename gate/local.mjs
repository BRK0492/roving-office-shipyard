// The shipyard on this computer: npm run yard [-- port]. Only this computer can open it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { kindOf, passThrough } from './gate.mjs';
import { settings } from './settings.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const YARD = settings();
if (!YARD.keycard) {
  console.error('No office yet. Run: npm run setup');
  process.exit(1);
}
const PORT = Number(process.argv[2]) || 8095;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.gz': 'application/octet-stream',
};
const PUBLIC = ['/src/', '/assets/', '/vendor/'];

function file(res, name, head) {
  const at = path.join(ROOT, name);
  const type = TYPES[path.extname(at)];
  if (!at.startsWith(ROOT + path.sep) || !type || !fs.existsSync(at) || !fs.statSync(at).isFile()) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
  if (head) res.end(); else fs.createReadStream(at).pipe(res);
}

http.createServer(async (req, res) => {
  try {
    const host = String(req.headers.host ?? '');
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) { res.writeHead(403).end(); return; }
    const url = new URL(req.url, `http://${host}`);
    const kind = kindOf(req.method, url.pathname, YARD);
    if (kind === 'live') {
      const stop = new AbortController();
      res.on('close', () => stop.abort());
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      const post = req.method === 'POST';
      const answer = await passThrough(new Request(url, {
        method: req.method, headers, signal: stop.signal,
        ...(post ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
      }), { ...YARD, insecure: true });
      const out = Object.fromEntries(answer.headers);
      const cookies = answer.headers.getSetCookie();
      if (cookies.length) out['set-cookie'] = cookies;
      res.writeHead(answer.status, out);
      res.flushHeaders();
      if (answer.body) Readable.fromWeb(answer.body).on('error', () => res.destroy()).pipe(res); else res.end();
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    const name = decodeURIComponent(url.pathname);
    if (kind === 'page') file(res, 'index.html', req.method === 'HEAD');
    else if (name === '/') res.writeHead(302, { location: `/office/${YARD.keycard}` }).end();
    else if (name === '/styles.css' || PUBLIC.some((p) => name.startsWith(p))) file(res, name, req.method === 'HEAD');
    else res.writeHead(404).end('Not found');
  } catch {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
    res.end('{"error":"the live office did not answer"}');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Shipyard: http://localhost:${PORT}/office/${YARD.keycard}`));
