import { readFileSync, writeFileSync } from 'node:fs';
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const [features, zh, output] = process.argv.slice(2);
if (!output) throw Error('node scripts/merge-ugc.mjs features.json zh-cn.json candidate.json');
const sidecar = read(features),
  dict = read(zh);
if (sidecar.project !== 'SoundEffectPlayer' || sidecar.kind !== 'sound' || sidecar.schemaVersion !== 1)
  throw Error('Expected SoundEffectPlayer v1');
const rows = read(new URL('../data/sound-v2.json', import.meta.url));
const hashes = read(new URL('../data/source-sha256.json', import.meta.url));
const skipped = [],
  seen = new Set();
let added = 0,
  unchanged = 0;
for (const r of rows) {
  const { id, tags } = r;
  const sourceSha256 = hashes[id];
  if (!/^\d+$/.test(id) || seen.has(id) || !/^[0-9a-f]{64}$/.test(sourceSha256))
    throw Error('Invalid ID or hash ' + id);
  seen.add(id);
  const meta = sidecar.resources[id]?.searchMetadata?.audio;
  const key = meta?.descriptionI18nKey;
  const skip = (reason) => skipped.push({ id, reason });
  if (!meta?.sourceSha256) {
    skip('no source hash');
    continue;
  }
  if (meta.sourceSha256 !== sourceSha256) {
    skip('audio changed');
    continue;
  }
  if (
    meta.status !== 'generated' ||
    key !== 'soundEffectPlayer.search.' + id + '.audio.detail' ||
    typeof dict[key] !== 'string' ||
    !dict[key].trim()
  ) {
    skip('no matching Chinese detail');
    continue;
  }
  const prefix = '【补充听感 7.3】';
  const fields = ['source', 'action', 'material', 'onomatopoeia', 'timbre', 'emotion', 'style'];
  const terms = [...new Set(fields.flatMap((k) => tags[k]))].join('、');
  const line =
    prefix + r.summary + '。' + terms + (tags.uses.length ? '。建议用途包括' + tags.uses.join('、') : '');
  if (dict[key].split('\n').includes(line)) {
    unchanged++;
    continue;
  }
  if (dict[key].includes(prefix) || dict[key].length + line.length + 1 > 20000) {
    skip('review existing supplement or length');
    continue;
  }
  dict[key] += '\n' + line;
  added++;
}
console.log(JSON.stringify({ added, unchanged, skipped }));
if (!added && !unchanged) throw Error('No matches, no file written');
writeFileSync(output, JSON.stringify(dict, null, 2) + '\n', { flag: 'wx' });
