// Collects the files the page really loads into a folder that can go online.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './settings.mjs';

const IMPORT = /(?:from\s*|import\s*\(?\s*)['"]([^'"\n]+)['"]/g;
const ASSETS = ['ui-theme.css', 'Inter-latin.woff2', 'JetBrainsMono-latin.woff2', 'arrivals.svg',
  'breather.svg', 'curiosity.svg', 'airmail.svg', 'shipyard-icon.svg'];

/** Every module /src/main.js leads to, as paths from the root of the repository. */
export function modules(start = 'src/main.js') {
  const seen = new Set();
  const todo = [start];
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file) || !fs.existsSync(path.join(ROOT, file))) continue;
    seen.add(file);
    for (const [, name] of fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(IMPORT)) {
      if (name === 'three') todo.push('vendor/three/build/three.module.js');
      else if (name.startsWith('three/addons/')) todo.push(`vendor/three/examples/jsm/${name.slice(13)}`);
      else if (name.startsWith('.')) todo.push(path.posix.join(path.posix.dirname(file), name));
      else if (name.startsWith('/')) todo.push(name.slice(1));
    }
  }
  return seen;
}

export function build(out) {
  const files = [...modules(), 'styles.css', ...ASSETS.map((n) => `assets/${n}`),
    ...fs.readdirSync(path.join(ROOT, 'assets/shipyard')).map((n) => `assets/shipyard/${n}`)];
  fs.rmSync(out, { recursive: true, force: true });
  const copy = (from, to) => {
    fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, from), path.join(out, to));
  };
  for (const file of files) copy(file, file);
  copy('index.html', 'yard.html');
  copy('LICENSE', 'licences/LICENSE.txt');
  copy('NOTICE', 'licences/NOTICE.txt');
  copy('THIRD_PARTY_NOTICES.txt', 'licences/THIRD_PARTY_NOTICES.txt');
  fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  fs.writeFileSync(path.join(out, '_headers'), [
    '/*', '  X-Robots-Tag: noindex, nofollow', '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: no-referrer', '  X-Frame-Options: DENY', ''].join('\n'));
  return files.length;
}
