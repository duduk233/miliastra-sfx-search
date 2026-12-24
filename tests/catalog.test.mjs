import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { digest, loadLatest, refreshMs } from '../skills/miliastra-sfx-search/scripts/catalog.mjs';
import worker from '../web/worker.js';

const row = JSON.parse(readFileSync('data/sound-v2.json'))[0];
const extra = JSON.parse(readFileSync('data/acoustic.json'))[row.id];
const text = JSON.stringify([[row], { [row.id]: extra }]);
const meta = { schema: 1, count: 1, sha256: await digest(text), game: '7.3' };
const fallback = () => ({ game: 'offline' });
test('check one pointer, cache by hash, then switch game and data together', async () => {
  let saved,
    calls = [],
    version = meta,
    body = text;
  const args = {
    read: () => saved,
    write: (value) => {
      saved = value;
    },
    fallback,
    request: (url) => {
      calls.push(url);
      return url.includes('catalog-v1.json?') ? JSON.stringify(version) : body;
    },
  };
  assert.equal((await loadLatest({ ...args, now: 0 })).rows[0].id, row.id);
  assert.equal(calls.length, 2);
  await loadLatest({ ...args, now: refreshMs - 1 });
  assert.equal(calls.length, 2);
  await loadLatest({ ...args, now: refreshMs });
  assert.equal(calls.length, 3);
  body = JSON.stringify([[{ ...row, name: '新音效' }], { [row.id]: extra }]);
  version = { ...meta, game: '7.4', sha256: await digest(body) };
  const update = await loadLatest({ ...args, now: refreshMs * 2 });
  assert.equal(update.rows[0].name, '新音效');
  assert.equal(update.game, '7.4');
  assert.equal(calls.length, 5);
});
test('invalid or unavailable updates never replace a usable snapshot', async () => {
  const saved = { meta, text, checked: 0 };
  for (const request of [
    () => {
      throw Error('offline');
    },
    () => '{',
    () => JSON.stringify({ ...meta, schema: 2 }),
    (url) => (url.includes('v1.json') ? JSON.stringify({ ...meta, sha256: '0'.repeat(64) }) : text),
    () => JSON.stringify({ ...meta, count: 3 }),
  ]) {
    let writes = 0;
    const args = { request, write: () => writes++, fallback, now: refreshMs + 1 };
    assert.equal((await loadLatest({ ...args, read: () => saved })).game, meta.game);
    assert.equal((await loadLatest({ ...args, read: () => ({ ...saved, text: 'bad' }) })).game, 'offline');
    assert.equal(writes, 0);
  }
});
test('read-only install can reuse bundled matching data with one request', async () => {
  let calls = 0;
  const res = await loadLatest({
    read: () => null,
    write: () => {
      throw Error('read-only');
    },
    seed: () => text,
    request: () => {
      calls++;
      return JSON.stringify(meta);
    },
    fallback,
  });
  assert.equal(res.game, meta.game);
  assert.equal(calls, 1);
});
test('web proxy rejects arbitrary paths and writes', async () => {
  for (const [path, method] of [
    ['audio/50208.mp3', 'GET'],
    ['audio/catalog-v1.json', 'POST'],
  ]) {
    assert.equal((await worker.fetch(new Request('https://example.com/' + path, { method }))).status, 404);
  }
});
test('the portable CLI consumes a changed catalog, reuses it offline and honors explicit offline mode', async () => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { execFileSync } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'sfx-cli-'));
  try {
    const body = JSON.stringify([[{ ...row, name: '更新测试' }], { [row.id]: extra }]);
    const manifest = { ...meta, game: '7.4', sha256: await digest(body) };
    const run = (mode) =>
      JSON.parse(
        execFileSync(
          process.execPath,
          [
            '--input-type=module',
            '-e',
            `
      const requests=[];
      globalThis.fetch=async(url)=>{
        requests.push(url);
        if(${JSON.stringify(mode)}!=='online')throw Error('unexpected request');
        return new Response(url.includes('v1.json') ? JSON.stringify(${JSON.stringify(
          manifest
        )}):${JSON.stringify(body)});
      };
      const {ready,find}=await import('./skills/miliastra-sfx-search/scripts/find.mjs');
      await Promise.all([ready(),ready()]);
      console.log(JSON.stringify({requests,hit:find({query:'${row.id}'}).hits[0].name}));
    `,
          ],
          {
            env: {
              ...process.env,
              XDG_CACHE_HOME: dir,
              MILIASTRA_SFX_OFFLINE: mode === 'offline' ? '1' : '0',
            },
          }
        )
      );
    const first = run('online');
    assert.equal(first.requests.length, 2);
    assert.equal(first.hit, '更新测试');
    assert.deepEqual(run('cache'), { requests: [], hit: '更新测试' });
    assert.deepEqual(run('offline'), { requests: [], hit: row.name });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
