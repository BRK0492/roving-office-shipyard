// The shipyard online (Cloudflare Worker). Files are served by Cloudflare itself; only
// addresses under /office/ come here, and only what the gate allows goes any further.
import { kindOf, passThrough } from './gate.mjs';

const PAGE = {
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const yard = { office: env.YARD_OFFICE, keycard: env.YARD_KEYCARD, crew: env.YARD_CREW };
    if (url.protocol === 'http:' && url.hostname !== 'localhost') {
      url.protocol = 'https:';
      return Response.redirect(url, 308);
    }
    const kind = kindOf(request.method, url.pathname, yard);
    if (kind === 'page') {
      const page = await env.ASSETS.fetch(new Request(new URL('/yard', url), { method: request.method }));
      const res = new Response(page.body, page);
      for (const [name, value] of Object.entries(PAGE)) res.headers.set(name, value);
      res.headers.set('cache-control', 'no-cache');
      return res;
    }
    if (kind === 'live') {
      try {
        return await passThrough(request, yard);
      } catch {
        return Response.json({ error: 'the live office did not answer' }, { status: 502 });
      }
    }
    return new Response('Not found', { status: 404, headers: PAGE });
  },
};
