import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { find } from '../skills/miliastra-sfx-search/scripts/find.mjs';

function loadClientModule() {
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
  return { def, Tail };
}

function assertLosslessJson(value, path = 'root') {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return;
  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value) && !Object.is(value, -0), `${path}: invalid JSON number ${value}`);
    return;
  }
  assert.equal(typeof value, 'object', `${path}: non-JSON type ${typeof value}`);
  if (Array.isArray(value)) {
    const proto = Object.getPrototypeOf(value);
    assert.equal(proto, Array.prototype, `${path}: non-plain array prototype`);
    assert.equal(Reflect.ownKeys(value).length, value.length + 1, `${path}: extra array keys`);
    for (let i = 0; i < value.length; i++) {
      assert.ok(Object.hasOwn(value, i), `${path}: sparse array hole at ${i}`);
      assertLosslessJson(value[i], `${path}[${i}]`);
    }
    return;
  }
  const proto = Object.getPrototypeOf(value);
  assert.ok(proto === Object.prototype || proto === null, `${path}: non-plain object prototype`);
  for (const key of Reflect.ownKeys(value)) {
    assert.equal(typeof key, 'string', `${path}: symbol key`);
    assert.ok(Object.prototype.propertyIsEnumerable.call(value, key), `${path}.${key}: non-enumerable`);
    assertLosslessJson(value[key], `${path}.${key}`);
  }
}

test('DSH cards use only our turn data, safe audio origins and no autoplay', () => {
  const { def, Tail } = loadClientModule();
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
  assert.equal(
    def.match({
      type: 'tool/result',
      data: { turn: 2, message: { isError: true }, meta: { miliastraSfx: [hit] } },
    }),
    null
  );
  assert.equal(
    def.match({
      type: 'tool/result',
      surfaceOp: 'replace',
      data: { turn: 2, meta: { miliastraSfx: [hit] } },
    }),
    null
  );
});

test('DSH 0.4 PTC sub-calls render through useChat with stable selector references', () => {
  const { Tail } = loadClientModule();
  const [firstHit, secondHit] = find({ query: '按钮', limit: 2 }).hits;
  const earlierList = [firstHit];
  const latestList = [secondHit];
  const otherTurnList = [firstHit];
  const nodes = new Map([
    [
      'call-turn-2',
      {
        kind: 'tool-call',
        data: {
          root: {
            phase: 'done',
            subCalls: [
              { kind: 'tool-result', seq: 10, isError: false, meta: { miliastraSfx: earlierList } },
              { kind: 'tool-result', seq: 12, isError: false, meta: { miliastraSfx: latestList } },
              { kind: 'tool-result', seq: 13, isError: false, meta: null },
              { kind: 'tool-result', seq: 14, isError: true, meta: { miliastraSfx: earlierList } },
            ],
          },
        },
      },
    ],
    [
      'call-turn-3',
      {
        kind: 'tool-call',
        data: {
          root: {
            kind: 'tool-result',
            seq: 20,
            isError: false,
            meta: { miliastraSfx: otherTurnList },
          },
        },
      },
    ],
  ]);
  const chat = {
    locations: {
      getTurn: (turn) => (turn === 2 ? ['call-turn-2'] : turn === 3 ? ['call-turn-3'] : []),
    },
    nodes: { get: (key) => nodes.get(key) },
  };
  let selectedA, selectedB;
  const useChat = (selector) => {
    selectedA = selector(chat);
    selectedB = selector(chat);
    return selectedA;
  };
  const turn = { turn: 2, end: 15, data: new Map() };
  const section = Tail({ turn, useChat });
  assert.ok(Object.is(selectedA, latestList));
  assert.ok(Object.is(selectedA, selectedB));
  const cards = section.children[0];
  assert.equal(cards.length, 1);
  const audio = cards[0].children.find((x) => x?.type === 'audio');
  assert.equal(audio.props.src, 'https://oss.070077.xyz/audio/' + secondHit.id + '.mp3');
  assert.equal(Tail({ turn: { turn: 2, data: new Map() }, useChat }), null);
});

test('DSH 0.4 host plugin emits lossless JSON and exports plugin metadata', async () => {
  const prevOffline = process.env.MILIASTRA_SFX_OFFLINE;
  process.env.MILIASTRA_SFX_OFFLINE = '1';
  const mockUrl = 'data:text/javascript,' + encodeURIComponent(
    'export function defineTool(def) { return def; } export class ToolArgsError extends Error {}'
  );
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === '@deepseek-ai/dsh-tools') {
        return { url: mockUrl, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
  try {
    const mod = await import('../dsh/index.mjs');
    let registeredSkill, registeredTool;
    mod.apply({
      skills: { register: (skill) => (registeredSkill = skill) },
      tools: { register: (tool) => (registeredTool = tool) },
    });
    assert.equal(registeredSkill.name, 'miliastra-sfx-search');
    assert.equal(registeredTool.host, 'independent');

    const cases = [
      { query: '破盾', limit: 3 },
      { query: '破盾', prefer: ['清脆'], maxMs: 2000, limit: 3 },
      { query: '破盾', previewOnly: true, limit: 2 },
      { ids: ['40196', '50208'] },
    ];
    for (const args of cases) {
      const value = await registeredTool.execute(args);
      assertLosslessJson(value, 'value');
      const meta = registeredTool.output.presentationMeta(args, value);
      assertLosslessJson(meta, 'meta');
      if (args.previewOnly) {
        assert.equal(meta, null);
      } else {
        assert.ok(Array.isArray(meta.miliastraSfx) && meta.miliastraSfx.length > 0);
      }
    }

    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    assert.equal(pkg.exports['./package.json'], './package.json');
    assert.equal(pkg.exports['./locale/*.json'], './dsh/locale/*.json');
    assert.equal(pkg.peerDependencies['@deepseek-ai/dsh-tools'], '>=0.1.0-rc.6');
    const zhMeta = JSON.parse(readFileSync('dsh/locale/zh.json', 'utf8'));
    const enMeta = JSON.parse(readFileSync('dsh/locale/en.json', 'utf8'));
    assert.ok(zhMeta.meta?.title && zhMeta.meta?.description);
    assert.ok(enMeta.meta?.title && enMeta.meta?.description);
  } finally {
    hooks.deregister();
    if (prevOffline === undefined) delete process.env.MILIASTRA_SFX_OFFLINE;
    else process.env.MILIASTRA_SFX_OFFLINE = prevOffline;
  }
});
