import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = (file) => readFileSync(file, 'utf8');
const ts = (file) => stripTypeScriptTypes(read(file)).replace(/^import .*$/gm, '');
const snapshot = JSON.stringify({
  rows: JSON.parse(read('data/sound-v2.json')),
  extras: JSON.parse(read('data/acoustic.json')),
  game: read('data/game-version.txt').trim(),
});
function page(source) {
  const script = [
    ts('src/views/SoundEffectPlayer/soundSearch.ts'),
    ts('src/engine.ts'),
    source,
    read('web/app.js'),
  ].join('\n');
  return read('web/index.html').replace('/*APP*/', () => script);
}
mkdirSync('.dist', { recursive: true });
mkdirSync('.packages', { recursive: true });
const online = page(read('skills/miliastra-sfx-search/scripts/catalog.mjs') + '\n' + read('web/online.js'));
writeFileSync(
  '.dist/index.html',
  online
    .replace('id="q"', 'id="q" disabled')
    .replace('role="status"></p>', 'role="status">正在加载音效索引…</p>')
);
writeFileSync('.dist/fallback.json', snapshot);
writeFileSync(
  '.packages/miliastra-sfx-search.html',
  page('const {rows,extras,game}=' + snapshot.replaceAll('<', '\\u003c') + ';')
);
