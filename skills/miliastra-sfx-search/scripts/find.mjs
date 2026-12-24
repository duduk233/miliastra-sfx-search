import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { createEngine } from './engine.mjs';

function loadCatalog() {
  const file = new URL('../assets/catalog.json.gz', import.meta.url);
  const [rows, extras] = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  return createEngine(rows, extras);
}
let engine;
export function find({ query = '', referenceId, prefer = [], maxMs, limit = 5 } = {}) {
  if (
    typeof query !== 'string' ||
    query.length > 240 ||
    !Array.isArray(prefer) ||
    prefer.length > 12 ||
    prefer.some((x) => typeof x !== 'string' || !x.trim() || x.length > 40)
  )
    throw Error('请提供关键词和最多 12 个简短偏好词');
  if (!query.trim() && !referenceId) throw Error('请填写 query 或 referenceId');
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw Error('limit 必须为 1–20 的整数');
  if (maxMs !== undefined && (!Number.isFinite(maxMs) || maxMs <= 0)) throw Error('maxMs 应为正数');
  engine ??= loadCatalog();
  const { expanded, hits } = engine.search({ query, referenceId, limit: Infinity });
  const preferences = [...new Set(prefer.map((x) => x.trim()))];
  const ranked = hits
    .filter(({ sound: s }) => maxMs === undefined || s.acousticMetrics.durationMs <= maxMs)
    .map(({ sound: s }) => {
      const text = [s.name, s.text, ...s.tags.uses, ...s.associations].join(' ');
      return {
        id: s.id,
        name: s.name,
        durationMs: s.acousticMetrics.durationMs,
        summary: s.summary,
        tags: [...new Set([...s.tags.onomatopoeia, ...s.tags.timbre, ...s.tags.uses])],
        matched: preferences.filter((x) => text.includes(x)),
        page: 'https://audio.070077.xyz/?id=' + s.id,
        preview: 'https://oss.xiaomol444.xyz/ugc-tool-data/SoundEffectPlayer/audio/' + s.id + '.mp3',
      };
    })
    .sort((a, b) => b.matched.length - a.matched.length);
  return { catalog: '7.3', expanded, total: ranked.length, hits: ranked.slice(0, limit) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(find(JSON.parse(process.argv[2] || '{}')), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
