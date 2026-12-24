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
  const { hits } = find({ query: '破盾', prefer: ['明亮'], maxMs: 2000, limit: 3 });
  assert.equal(hits.length, 3);
  assert.ok(hits.every((x) => x.durationMs <= 2000));
  assert.ok(hits[0].matched.includes('明亮'));
  assert.equal(find({ query: '破盾', maxMs: 1000 }).total, 0);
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
