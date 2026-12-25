import assert from 'node:assert/strict';
import test from 'node:test';
import { createEngine, axes } from '../src/engine.ts';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const rows = require('../data/sound-v2.json');
const extras = require('../data/acoustic.json');
const { search, describe } = createEngine(rows, extras);
test('all source IDs and normalized features', () => {
  assert.ok(rows.length >= 2047);
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  assert.equal(Object.keys(extras).length, rows.length);
  for (const { id } of rows) {
    const { values, extra, acoustic } = describe(id);
    assert.equal(extra.envelope.length, 64);
    assert.ok(
      [...Object.values(values), ...acoustic].every((x) => x >= 0 && x <= 1),
      id
    );
    assert.deepEqual(Object.keys(values), Object.keys(axes));
  }
});
test('qualified queries and exclusions', () => {
  for (const query of ['情绪:紧张 心跳', '用途:破盾', '材质:玻璃', '按钮 -风格:可爱', '50870', '50908']) {
    const result = search({ query });
    assert.ok(result.total, query);
    if (query.includes('-')) assert.ok(result.hits.every((x) => !x.sound.tags.style.includes('可爱')));
  }
});
test('reference excluded and related buttons first', () => {
  const { hits, total } = search({ referenceId: '50208', limit: 5 });
  assert.equal(total, 2046);
  assert.ok(hits.every((x) => x.sound.id !== '50208' && x.sound.name.includes('按钮')));
});
test('two simultaneous directions and impossible constraints', () => {
  const base = describe('50208');
  const { hits } = search({ referenceId: base.id, query: '按钮', adjustments: { weight: 15, tail: -10 } });
  assert.ok(hits.length);
  for (const { sound: s } of hits) {
    assert.ok(s.values.weight > base.values.weight && s.values.tail < base.values.tail);
  }
  assert.equal(search({ referenceId: '50208', query: '50208' }).total, 0);
  const max = rows.find((r) => describe(r.id).values.elasticity === 1);
  assert.equal(search({ referenceId: max.id, adjustments: { elasticity: 1 } }).total, 0);
});
test('absolute targets and invalid requests', () => {
  assert.equal(search({ target: { elasticity: 100 } }).hits[0].sound.values.elasticity, 1);
  for (const options of [
    { referenceId: 'bad' },
    { target: { weight: 102 } },
    { adjustments: { tail: 1 } },
    { target: { bad: 20 } },
  ])
    assert.throws(() => search(options));
});
test('100 evenly spaced references, both directions on every axis', () => {
  for (let i = 0; i < 100; i++) {
    const base = describe(rows[Math.floor(((i + 0.5) * rows.length) / 100)].id);
    for (const k of Object.keys(axes))
      for (const d of [-15, 15]) {
        const { hits } = search({ referenceId: base.id, adjustments: { [k]: d }, limit: 5 });
        const possible = rows.some((r) => (describe(r.id).values[k] - base.values[k]) * Math.sign(d) >= 0.01);
        assert.equal(!!hits.length, possible);
        assert.ok(hits.every((x) => (x.sound.values[k] - base.values[k]) * d > 0));
      }
  }
});
test('plain keywords include use cases and exact identifiers', () => {
  for (const query of ['破盾', '开宝箱', '获得奖励']) {
    assert.equal(search({ query }).total, search({ query: '用途:' + query }).total);
  }
  for (const id of ['50208', '50908']) {
    assert.equal(search({ query: id }).total, 1);
    assert.equal(search({ query: id }).hits[0].sound.id, id);
  }
});
test('common language and name-first browsing', () => {
  for (const query of ['挥剑', '清脆的按钮点击声', '打雷', '下雨', '咻 飞箭', '玻璃破碎']) {
    assert.ok(search({ query }).total > 0, query);
  }
  for (const query of ['水泡', '脚步', '爆炸']) {
    assert.ok(search({ query }).hits[0].sound.name.includes(query));
  }
  assert.deepEqual(search({ query: '材质:玻璃 动作:开裂' }).hits.map(h => h.sound.id).sort(), ['51075', '51076']);
  assert.ok(search({ query: '材质:玻璃 动作:碎裂' }).total > 0);
  assert.ok(search({ query: '卡点:零前摇 破盾' }).total > 0);
  assert.ok(search({ query: '场景:篝火' }).total > 0);
  assert.ok(search({ query: '软弹 按钮' }).hits.some((h) => h.sound.id === '50208'));
  assert.ok(search({ query: '两声 炸开 滚远 雷' }).hits.some((h) => h.sound.id === '10009'));
  assert.ok(
    search({ query: '玻璃破碎' })
      .hits.slice(0, 3)
      .some((h) => h.sound.summary.includes('玻璃'))
  );
});
