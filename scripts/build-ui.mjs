import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = (file) => readFileSync(file, 'utf8');
const ts = (file) => stripTypeScriptTypes(read(file)).replace(/^import .*$/gm, '');
const data = (name) => JSON.stringify(JSON.parse(read('data/' + name + '.json'))).replaceAll('<', '\\u003c');
const script = [
  ts('src/views/SoundEffectPlayer/soundSearch.ts'),
  ts('src/engine.ts'),
  'const rows=' + data('sound-v2') + ',extras=' + data('acoustic') + ';',
  read('web/app.js'),
].join('\n');
mkdirSync('.dist', { recursive: true });
writeFileSync(
  '.dist/index.html',
  read('web/index.html').replace('/*APP*/', () => script)
);
