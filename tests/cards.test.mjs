import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { find } from '../skills/miliastra-sfx-search/scripts/find.mjs';

test('DSH cards use only our turn data, safe audio origins and no autoplay', () => {
  let def, Tail;
  const React = {
    createElement: (type, props, ...children) =>
      typeof type === 'function' ? type(props) : { type, props, children },
    useState: (x) => [x, () => {}],
  };
  const window = {
    __ModuleLoader__: {
      load(mod) {
        mod
          .factory(() => React)
          .apply({
            effect: (fn) => fn(),
            slots: {
              inject: (_, fn) => fn(),
              register: (_, component) => {
                Tail = component;
              },
            },
            uiConversation: {
              events: {
                register: (item) => {
                  def = item;
                  return () => {};
                },
              },
            },
          });
      },
    },
  };
  runInNewContext(readFileSync('dsh/client.js', 'utf8'), { window });
  const hit = find({ query: '50208' }).hits[0];
  const event = {
    type: 'tool/result',
    data: {
      turn: 2,
      meta: {
        miliastraSfx: [
          { ...hit, preference: '匹配偏好 · 清脆' },
          { ...hit, id: '../other' },
        ],
      },
    },
  };
  assert.equal(def.match({ type: 'tool/result', data: { turn: 2, meta: { items: [hit] } } }), null);
  assert.equal(def.match(event).id, '2');
  const state = def.start(null, { event });
  const row = def.buildLocationData({ state }, 'turn');
  const turn = { data: new Map([[row.key, row.value]]) };
  assert.equal(Tail({ turn }), null);
  turn.end = 3;
  const cards = Tail({ turn }).children[0];
  assert.equal(cards.length, 1);
  assert.match(JSON.stringify(cards), /匹配偏好 · 清脆/);
  assert.match(JSON.stringify(cards), /⏱ /);
  const audio = cards[0].children.find((x) => x?.type === 'audio');
  assert.equal(audio.props.src, 'https://oss.070077.xyz/audio/50208.mp3');
  assert.equal(audio.props.preload, 'none');
  assert.equal(audio.props.autoPlay, undefined);
  assert.equal(hit.preview, audio.props.src);
});
