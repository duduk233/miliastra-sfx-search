import { readFile, writeFile, mkdir, rename, unlink } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { loadLatest, digest } from './catalog.mjs';

export async function refresh(fallback) {
  const dir = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'miliastra-sfx-search');
  const file = join(dir, 'catalog-v1.gz');
  let checked = 0;
  const result = await loadLatest({
    fallback,
    async seed(meta) {
      const { rows, extras } = fallback();
      const text = JSON.stringify([rows, extras]);
      if ((await digest(text)) === meta.sha256) return text;
    },
    async read() {
      const saved = JSON.parse(gunzipSync(await readFile(file), { maxOutputLength: 32_000_000 }));
      checked = saved.checked;
      return saved;
    },
    async write(record) {
      checked = record.checked;
      await mkdir(dir, { recursive: true, mode: 0o700 });
      const tmp = file + '.' + crypto.randomUUID();
      try {
        await writeFile(tmp, gzipSync(JSON.stringify(record)), { flag: 'wx', mode: 0o600 });
        await rename(tmp, file);
      } finally {
        await unlink(tmp).catch(() => {});
      }
    },
  });
  return { ...result, checked };
}
