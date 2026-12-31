// Rebuilds assets/shipyard from the model code in this folder: npm run yard:models
// Draws the models in a headless Chrome, once in full and once in a lighter version for
// phones. Set CHROME to the browser's path if it is not found by itself.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'assets', 'shipyard');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.gz': 'application/octet-stream', '.webp': 'image/webp' };
const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found; set CHROME to its path');

function bake(query) {
  return new Promise((resolve, reject) => {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'yard-'));
    let browser;
    const files = new Map();
    const finish = (error, text) => {
      clearTimeout(timer);
      browser?.kill();
      server.close();
      server.closeAllConnections();
      if (error) reject(error); else resolve({ files, text });
    };
    const timer = setTimeout(() => finish(new Error('took too long')), 180_000);
    const server = http.createServer((req, res) => {
      const { pathname } = new URL(req.url, 'http://localhost');
      if (req.method === 'POST') {
        const parts = [];
        req.on('data', (d) => parts.push(d));
        req.on('end', () => {
          res.end('ok');
          const body = Buffer.concat(parts);
          if (pathname.startsWith('/save/')) files.set(path.basename(pathname), body);
          if (pathname === '/done') {
            const text = body.toString();
            finish(text.startsWith('ERR') ? new Error(text) : null, text);
          }
        });
        return;
      }
      const at = path.join(ROOT, pathname === '/' ? 'tools/shipyard-models/index.html' : pathname);
      if (!at.startsWith(ROOT + path.sep) || !TYPES[path.extname(at)] || !fs.existsSync(at)) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(at)] });
      fs.createReadStream(at).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      browser = spawn(CHROME, [
        '--headless=new', '--no-first-run', `--user-data-dir=${profile}`, '--window-size=1600,1100',
        `http://127.0.0.1:${server.address().port}/${query}`,
      ], { stdio: 'ignore' });
    });
  });
}

const full = await bake('');
const lite = await bake('?lite');
fs.mkdirSync(OUT, { recursive: true });
for (const old of fs.readdirSync(OUT)) if (/^(full|lite)/.test(old)) fs.rmSync(path.join(OUT, old));
for (const { files, text } of [full, lite]) {
  for (const [name, bytes] of files) fs.writeFileSync(path.join(OUT, name), bytes);
  console.log(text);
}
