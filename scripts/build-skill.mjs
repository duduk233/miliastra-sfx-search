import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, cpSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const path = 'skills/miliastra-sfx-search';
const target = '.packages/miliastra-sfx-search';
const code = ['src/views/SoundEffectPlayer/soundSearch.ts', 'src/engine.ts']
  .map((file) =>
    stripTypeScriptTypes(readFileSync(file, 'utf8'), { mode: 'transform' }).replace(/^import .*$/gm, '')
  )
  .join('\n');
writeFileSync(path + '/scripts/engine.mjs', '// Generated from src by scripts/build-skill.mjs\n' + code);
const data = ['sound-v2', 'acoustic'].map((name) =>
  JSON.parse(readFileSync('data/' + name + '.json', 'utf8'))
);
mkdirSync(path + '/assets', { recursive: true });
cpSync('data/game-version.txt', path + '/assets/game-version.txt');
writeFileSync(path + '/assets/catalog.json.gz', gzipSync(JSON.stringify(data), { level: 9 }));
mkdirSync(target, { recursive: true });
for (const file of ['agents', 'scripts', 'assets', 'SKILL.md'])
  cpSync(path + '/' + file, target + '/' + file, { recursive: true });
