// Serves the current rules at /pack.json, straight from the main branch, so the weekly update reaches everyone without a deploy.
// If GitHub cannot be reached, the copy built into the site is served. Only this path runs code; the rest is static files.
const SOURCE = 'https://raw.githubusercontent.com/obasaolorunfemi-ai/chisel/main/packs/default.json';

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    let body;
    try {
      const res = await fetch(SOURCE, { cf: { cacheTtl: 3600, cacheEverything: true }, signal: AbortSignal.timeout(5000) });
      if (res.ok) body = res.body;
    } catch { /* fall back below */ }
    if (!body) return env.ASSETS.fetch(request);
    return new Response(request.method === 'HEAD' ? null : body, {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' },
    });
  },
};
