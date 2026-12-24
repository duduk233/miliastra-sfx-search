// Only expose the two public catalog routes. Do not forward cookies or user input.
export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (request.method !== 'GET' || !/^\/audio\/catalog-(v1|[0-9a-f]{64})\.json$/.test(path))
      return new Response('Not found', { status: 404 });
    const latest = path.endsWith('catalog-v1.json');
    const bucket = Math.floor(Date.now() / 21600000);
    const upstream = await fetch('https://oss.070077.xyz' + path + (latest ? '?t=' + bucket : ''), {
      redirect: 'manual',
    });
    if (!upstream.ok) return new Response('Catalog unavailable', { status: 502 });
    return new Response(upstream.body, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': latest ? 'no-store' : 'public,max-age=31536000,immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
