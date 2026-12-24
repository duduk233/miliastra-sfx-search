const cacheName = 'miliastra-sfx-v1';
const cacheKey = '/catalog-cache';
const catalogData = await loadLatest({
  root: '/audio/',
  async read() {
    const response = await (await caches.open(cacheName)).match(cacheKey);
    return response?.json();
  },
  async write(value) {
    const cache = await caches.open(cacheName);
    await cache.put(cacheKey, new Response(JSON.stringify(value)));
  },
  async fallback() {
    const response = await fetch('/fallback.json');
    if (!response.ok) throw Error('无法读取备用索引');
    return response.json();
  },
}).catch((error) => {
  document.getElementById('context').textContent = '音效索引加载失败，请检查网络并刷新。';
  throw error;
});
const { rows, extras, game } = catalogData;
document.getElementById('q').disabled = false;
