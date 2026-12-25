// Shared by the hosted page, DSH and the portable CLI. Only fixed paths are fetched.
export const catalogRoot = 'https://oss.070077.xyz/audio/';
export const refreshMs = 6 * 60 * 60 * 1000;
const catalogFields = ['source', 'action', 'material', 'onomatopoeia', 'timbre', 'emotion', 'style', 'uses'];
export async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}
function strings(x) {
  return Array.isArray(x) && x.every((v) => typeof v === 'string');
}
function validateMeta(m) {
  if (
    m?.schema !== 1 ||
    !/^\d+\.\d+$/.test(m.game) ||
    typeof m.game !== 'string' ||
    typeof m.sha256 !== 'string' ||
    !Number.isSafeInteger(m.count) ||
    m.count < 1 ||
    !/^[a-f0-9]{64}$/.test(m.sha256)
  )
    throw Error('索引清单无效');
}
export async function decodeCatalog(meta, text) {
  validateMeta(meta);
  if (typeof text !== 'string' || text.length > 16_000_000 || (await digest(text)) !== meta.sha256)
    throw Error('索引校验失败');
  const [rows, extras] = JSON.parse(text);
  if (
    !Array.isArray(rows) ||
    rows.length !== meta.count ||
    new Set(rows.map((r) => r.id)).size !== meta.count ||
    Object.keys(extras).length !== meta.count
  )
    throw Error('索引数量不符');
  for (const r of rows) {
    const x = extras[r.id],
      m = r.acousticMetrics;
    if (
      typeof r.id !== 'string' ||
      !/^\d{5}$/.test(r.id) ||
      !strings([r.name, r.summary, r.description]) ||
      (r.syncProfile !== undefined && typeof r.syncProfile !== 'string') ||
      (r.suggestedScenes !== undefined && !strings(r.suggestedScenes)) ||
      !(m.durationMs > 0) ||
      !strings(r.associations) ||
      !catalogFields.every((f) => strings(r.tags[f])) ||
      !Array.isArray(x.envelope) ||
      x.envelope.length !== 64 ||
      !Array.isArray(m.bandPercent) ||
      m.bandPercent.length !== 3 ||
      ![
        ...x.envelope,
        ...m.bandPercent,
        m.centroidHz,
        m.activeSpanMs,
        m.durationMs,
        r.perception.elasticity,
        x.attackMs,
        x.tailMs,
        x.density,
        x.crestDb,
        x.flatness,
        x.endEnergy,
      ].every((n) => Number.isFinite(n) && n >= 0)
    )
      throw Error('索引记录无效 ' + r.id);
  }
  return { rows, extras, game: meta.game, sha256: meta.sha256 };
}
async function get(url, max, timeout) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeout),
    redirect: 'error',
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  const stream = response.body.getReader(),
    decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await stream.read();
    if (done) return text + decoder.decode();
    max -= value.length;
    if (max < 0) {
      await stream.cancel();
      throw Error('索引过大');
    }
    text += decoder.decode(value, { stream: true });
  }
}
export async function loadLatest({
  root = catalogRoot,
  read,
  write,
  fallback,
  seed,
  request = get,
  now = Date.now(),
}) {
  let saved, valid;
  try {
    saved = await read();
    if (saved) valid = await decodeCatalog(saved.meta, saved.text);
  } catch {
    saved = null;
  }
  if (valid && now >= saved.checked && now - saved.checked < refreshMs) return valid;
  try {
    const meta = JSON.parse(
      await request(root + 'catalog-v1.json?t=' + Math.floor(now / refreshMs), 4096, 2500)
    );
    validateMeta(meta);
    const text =
      valid && valid.sha256 === meta.sha256
        ? saved.text
        : (await seed?.(meta)) ??
          (await request(root + 'catalog-' + meta.sha256 + '.json', 16_000_000, 6500));
    const latest = await decodeCatalog(meta, text);
    try {
      await write({ meta, text, checked: now });
    } catch {
      /* Read-only host. */
    }
    return latest;
  } catch {
    return valid ?? fallback();
  }
}
