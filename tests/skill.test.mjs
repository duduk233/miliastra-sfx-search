import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { find } from '../skills/miliastra-sfx-search/scripts/find.mjs';

test('portable catalog matches website data', () => {
  const packed = JSON.parse(gunzipSync(readFileSync('skills/miliastra-sfx-search/assets/catalog.json.gz')));
  assert.deepEqual(
    packed,
    ['sound-v2', 'acoustic'].map((k) => JSON.parse(readFileSync('data/' + k + '.json')))
  );
});
test('skill handles duration, preferences, exclusions and links', () => {
  const { hits } = find({ query: '破盾', prefer: ['清脆'], maxMs: 2000, limit: 3 });
  assert.equal(hits.length, 3);
  assert.ok(hits.every((x) => x.durationMs <= 2000));
  assert.ok(hits[0].matched.includes('清脆'));
  assert.ok(typeof hits[0].description === 'string' && hits[0].description.length > 20);
  assert.ok(typeof hits[0].syncProfile === 'string' && hits[0].syncProfile.length > 0);
  assert.ok(Array.isArray(hits[0].suggestedScenes) && hits[0].suggestedScenes.length > 0);
  assert.ok(find({ query: '破盾', maxMs: 1000 }).hits.some(x => x.id === '40205'));
  assert.equal(find({ query: '50208' }).hits[0].page, 'https://audio.070077.xyz/?id=50208');
  assert.ok(
    find({ query: '按钮 -金属', referenceId: '50208' }).hits.every(
      (x) => x.id !== '50208' && !x.name.includes('金属')
    )
  );
  assert.throws(() => find({ query: '破盾', limit: -1 }));
  assert.throws(() => find({ referenceId: 'missing' }));
  assert.throws(() => find({}));
});
test('soft preferences keep similar buttons ahead of unrelated heavy sounds', () => {
  const result = find({ referenceId: '50208', prefer: ['厚重'], limit: 3 });
  assert.deepEqual(
    result.hits.map((x) => x.id).sort(),
    ['50209', '50210', '50211']
  );
});
test('duration-only misses explain the limit without silently relaxing it', () => {
  const allShield = find({ query: '破盾', limit: 20 });
  const result = find({ query: '破盾', maxMs: 743 });
  assert.deepEqual(result.hits, []);
  assert.deepEqual(result.durationFilter, { before: allShield.total, shortestMs: 744, maxMs: 743 });
  assert.equal(find({ query: '不存在的音效', maxMs: 1000 }).durationFilter, undefined);
});
test('everyday search terms expand without touching explicit facets or exclusions', () => {
  for (const query of ['开门 金属', '关门', '足音']) assert.ok(find({ query }).total);
  for (const query of ['金属撞击', '金属 撞击']) assert.equal(find({ query }).hits[0].id, '51054');
  assert.equal(find({ query: '动作:撞击 金属 -足音' }).expanded, '动作:撞击 金属 -足音');
});
