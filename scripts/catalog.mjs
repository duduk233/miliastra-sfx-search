import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { decodeCatalog, digest } from '../skills/miliastra-sfx-search/scripts/catalog.mjs';
const target = '.packages/oss/';
const files = ['sound-v2.json', 'acoustic.json'];
const raw = files.map((f) => readFileSync('data/' + f, 'utf8'));
const data = raw.map((s) => JSON.parse(s));
const text = JSON.stringify(data);
const meta = {
  schema: 1,
  game: readFileSync('data/game-version.txt', 'utf8').trim(),
  count: data[0].length,
  sha256: await digest(text),
};
await decodeCatalog(meta, text);
mkdirSync(target, { recursive: true });
const objects = ['catalog-' + meta.sha256 + '.json', ...files, 'catalog-v1.json'];
[text, ...raw, JSON.stringify(meta)].forEach((body, i) => writeFileSync(target + objects[i], body));
console.log(meta);
if (process.argv.includes('--publish')) {
  // Publish the pointer last, after all data objects are available.
  const { execFileSync } = await import('node:child_process');
  const bucket = process.env.R2_BUCKET;
  if (!bucket) throw Error('Set R2_BUCKET');
  for (const name of objects) {
    execFileSync(
      'wrangler',
      [
        'r2',
        'object',
        'put',
        bucket + '/audio/' + name,
        '--remote',
        '--file',
        target + name,
        '--content-type',
        'application/json',
        '--cache-control',
        name === objects[0] ? 'public, max-age=31536000, immutable' : 'no-cache, max-age=0',
      ],
      { stdio: 'inherit' }
    );
  }
}
