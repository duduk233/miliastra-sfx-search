import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { createEngine } from './engine.mjs';

import { refresh } from './update.mjs';
import { refreshMs } from './catalog.mjs';

function bundled() {
  const file = new URL('../assets/catalog.json.gz', import.meta.url);
  const [rows, extras] = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  return {
    rows,
    extras,
    game: readFileSync(new URL('../assets/game-version.txt', import.meta.url), 'utf8').trim(),
  };
}
function install({ rows, extras, game }) {
  engine = createEngine(rows, extras);
  catalog = game;
}
let pending,
  nextCheck = 0;
export let catalog;
export async function ready() {
  if (process.env.MILIASTRA_SFX_OFFLINE === '1' || Date.now() < nextCheck) return;
  pending ??= refresh(bundled)
    .then((data) => {
      install(data);
      const expires = data.checked + refreshMs;
      nextCheck =
        data.sha256 && Number.isFinite(expires) && expires > Date.now() ? expires : Date.now() + 60000;
    })
    .finally(() => {
      pending = undefined;
    });
  await pending;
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
  if (!engine) install(bundled());
  const { expanded, hits } = engine.search({ query, referenceId, limit: Infinity });
  const preferences = [...new Set(prefer.map((x) => x.trim()))];
  const ranked = hits
    .filter(({ sound: s }) => maxMs === undefined || s.acousticMetrics.durationMs <= maxMs)
    .map(({ sound: s, cost }) => {
      const text = [s.name, s.text, ...s.tags.uses, ...s.associations, ...s.suggestedScenes].join(' ');
      const matched = preferences.filter((x) => text.includes(x));
      // A soft preference can break close ties without replacing the reference sound.
      const score = referenceId
        ? cost - (0.08 * matched.length) / (preferences.length || 1)
        : -matched.length;
      return {
        score,
        id: s.id,
        name: s.name,
        durationMs: s.acousticMetrics.durationMs,
        summary: s.summary,
        description: s.description,
        ...(s.syncProfile ? { syncProfile: s.syncProfile } : {}),
        ...(s.suggestedScenes.length ? { suggestedScenes: s.suggestedScenes } : {}),
        tags: [...new Set([...s.tags.onomatopoeia, ...s.tags.timbre, ...s.tags.uses])],
        matched,
        page: 'https://audio.070077.xyz/?id=' + s.id,
        preview: 'https://oss.070077.xyz/audio/' + s.id + '.mp3',
      };
    })
    .sort((a, b) => a.score - b.score);
  const result = {
    catalog,
    expanded,
    total: ranked.length,
    hits: ranked.slice(0, limit).map(({ score, ...hit }) => hit),
  };
  if (hits.length && !ranked.length) {
    const shortestMs = Math.min(...hits.map(({ sound }) => sound.acousticMetrics.durationMs));
    result.durationFilter = { maxMs, before: hits.length, shortestMs };
    result.hint =
      '共匹配 ' + hits.length + ' 条，最短整段为 ' + shortestMs + ' ms，均超过 ' + maxMs + ' ms。';
  }
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = JSON.parse(process.argv[2] || '{}');
    await ready();
    console.log(JSON.stringify(find(args), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
