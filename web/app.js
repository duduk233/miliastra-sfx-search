document.querySelector('#guide .step').textContent = 'MILIASTRA　/　' + game + ' · ' + rows.length + ' 条';
const engine = createEngine(rows, extras);
const el = (id) => document.getElementById(id);
const make = (tag, text, cls = '') => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
};
let ref = engine.describe('50208'),
  adjustments = {},
  limit = 10,
  browse = true;
const ids = new Set(rows.map((r) => r.id));
const stack = [];
let browseQuery = '',
  similarQuery = '';
const audio = document.querySelector('audio');
let current = '',
  local = null,
  blob;
function syncPlay() {
  for (const node of document.querySelectorAll('.play')) {
    const active = current === node.dataset.id && !audio.paused;
    node.classList.toggle('active', active);
    node.textContent = active ? 'Ⅱ' : '▶';
  }
}
audio.onplay = audio.onpause = syncPlay;
function playButton(s) {
  const btn = make('button', '▶', 'play');
  btn.dataset.id = s.id;
  btn.setAttribute('aria-label', '试听 ' + s.id);
  btn.onclick = () => {
    if (current === s.id && !audio.paused) {
      audio.pause();
      return;
    }
    audio.pause();
    if (blob) URL.revokeObjectURL(blob);
    current = s.id;
    if (local && !local.has(s.id)) {
      audio.removeAttribute('src');
      audio.load();
      el('now').textContent = '目录内缺少 ' + s.id + '.mp3';
      return;
    }
    audio.src = local
      ? (blob = URL.createObjectURL(local.get(s.id)))
      : 'https://oss.070077.xyz/audio/' + s.id + '.mp3';
    el('now').textContent = s.id + ' · ' + s.name;
    audio.play().catch((err) => {
      if (err.name !== 'AbortError' && current === s.id)
        el('now').textContent = '播放失败，请检查网络或选择本地 MP3 目录';
    });
  };
  return btn;
}
function setSource(files) {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  if (blob) URL.revokeObjectURL(blob);
  blob = null;
  current = '';
  local = files;
  el('online').hidden = !files;
  el('source').textContent = files ? '本地 · ' + files.size + ' 条' : '选择本地 MP3 目录';
  el('now').textContent = files ? '本地模式，缺少文件时不会联网。' : '在线模式，点击播放后加载音效。';
  syncPlay();
}
el('online').onclick = () => setSource(null);
el('folder').onchange = (e) => {
  const files = new Map();
  for (const file of e.target.files) {
    const id = file.name.match(/^(\d+)\.mp3$/i)?.[1];
    if (id && ids.has(id)) files.set(id, file);
  }
  e.target.value = '';
  if (!files.size) {
    el('now').textContent = '未找到匹配的编号 MP3 文件，仍使用原来的音源。';
    return;
  }
  setSource(files);
};
const signed = (n) => (n > 0 ? '+' + n : String(n));
function reference(s, state) {
  ref = s;
  adjustments = state?.adjustments ?? {};
  browse = false;
  limit = state?.limit ?? 10;
  el('tuning').open = state?.open ?? !matchMedia('(max-width:800px)').matches;
  el('ref').textContent = '参照音效　/　' + s.id;
  el('name').textContent = s.name;
  el('desc').textContent = s.summary;
  el('sync').hidden = !s.syncProfile;
  el('sync').textContent = s.syncProfile ? '⏱ ' + s.syncProfile : '';
  el('detail').textContent = s.description || '';
  el('scenes').hidden = !s.suggestedScenes?.length;
  el('scenes').replaceChildren(...(s.suggestedScenes ?? []).map((txt) => make('li', txt)));
  el('metrics').textContent =
    '有效时长 ' +
    s.acousticMetrics.activeSpanMs +
    ' ms　起音 ' +
    s.extra.attackMs +
    ' ms　尾音 ' +
    s.extra.tailMs +
    ' ms';
  el('listen').replaceChildren(playButton(s));
  el('wave').replaceChildren(
    ...s.extra.envelope.map((v) => {
      const i = make('i', '');
      i.style.height = Math.max(3, Math.sqrt(v) * 10) + '%';
      return i;
    })
  );
  el('controls').replaceChildren();
  for (const [k, [lo, hi]] of Object.entries(axes)) {
    const label = make('label', '', 'control'),
      input = make('input', ''),
      out = make('output', '0');
    const start = Math.round(s.values[k] * 100);
    input.type = 'range';
    input.value = start + (adjustments[k] ?? 0);
    if (adjustments[k]) {
      out.textContent = signed(adjustments[k]);
      out.className = 'changed';
    }
    input.id = k;
    input.oninput = () => {
      const delta = Number(input.value) - start;
      if (delta) adjustments[k] = delta;
      else delete adjustments[k];
      out.textContent = signed(delta);
      out.className = delta ? 'changed' : '';
      browse = false;
      limit = 10;
      render();
    };
    label.append(make('span', lo), input, make('span', hi), out);
    el('controls').append(label);
  }
  if (!state?.init) render();
}
function render() {
  el('guide').hidden = !browse;
  el('panel').hidden = browse;
  el('browse').setAttribute('aria-pressed', String(browse));
  el('similar').setAttribute('aria-pressed', String(!browse));

  el('back').hidden = browse || !stack.length;
  const query = el('q').value.normalize('NFKC').trim();
  const exact = ids.has(query);
  el('similar').textContent = '找相似 · ' + (exact ? query : ref.id);
  const url = new URL(location.href);
  const selected = exact ? query : browse ? null : ref.id;
  if (location.protocol.startsWith('http') && url.searchParams.get('id') !== selected) {
    if (selected) url.searchParams.set('id', selected);
    else url.searchParams.delete('id');
    history.replaceState(null, '', url);
  }
  const { total, hits, expanded } = engine.search({
    query: el('q').value,
    limit,
    ...(browse || exact ? {} : { referenceId: ref.id, adjustments }),
  });
  el('context').textContent =
    exact && !browse
      ? '按编号在全库查找，暂不应用参照和滑杆。'
      : expanded !== query
      ? '按「' + expanded + '」匹配'
      : browse
      ? '输入关键词后点 ▶ 试听，选择「找相似」查看同类音效。'
      : '参照 ' + ref.id + ' · 滑杆按方向筛选，幅度用于排序。';

  el('title').textContent = exact
    ? '编号查询'
    : browse
    ? '全部素材'
    : Object.keys(adjustments).length
    ? '按听感调整'
    : '相似音效';
  el('count').textContent = hits.length + ' / ' + total + ' 条';
  el('more').hidden = hits.length >= total;
  el('list').replaceChildren();
  if (!total) {
    const empty = make('div', '', 'inside');
    empty.append(
      make(
        'p',
        browse
          ? '没有匹配项。试试把词拆开，如「按钮 清脆」，或减少一个条件。'
          : '没有同时符合参照和筛选条件的音效。'
      )
    );
    if (!browse) {
      const all = make('button', '在全库搜索');
      all.onclick = () => {
        browseQuery = query;
        switchMode(true);
      };
      empty.append(all);
    }
    el('list').append(empty);
  }
  for (const { sound: s, changes } of hits) {
    const item = make('div', '', 'row'),
      info = make('div', '', 'info'),
      pick = make('button', '找相似');
    const diff = changes
      .sort((a, b) => Number(b.key in adjustments) - Number(a.key in adjustments))
      .slice(0, Math.max(3, Object.keys(adjustments).length))
      .map(({ key, delta }) => axes[key][1] + ' ' + signed(delta));
    const copy = make('button', '复制 ' + s.id, 'copy');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(s.id);
        copy.textContent = '已复制 ' + s.id;
        setTimeout(() => {
          copy.textContent = '复制 ' + s.id;
        }, 1600);
      } catch {
        window.prompt('请手动复制音效编号', s.id);
      }
    };
    info.append(
      make('b', s.name),
      make('p', s.summary),
      ...(s.syncProfile ? [make('span', '⏱ ' + s.syncProfile, 'sync-pill')] : []),
      make(
        'small',
        [...new Set([...s.tags.onomatopoeia, ...s.tags.timbre, ...s.tags.uses])].slice(0, 5).join(' · '),
        'tags'
      ),
      copy,
      make(
        'small',
        '整段 ' +
          s.acousticMetrics.durationMs +
          ' ms · 有效 ' +
          s.acousticMetrics.activeSpanMs +
          ' ms　' +
          diff.join('　')
      )
    );
    if (s.description || s.suggestedScenes?.length) {
      const det = make('details', '', 'more-detail');
      det.append(make('summary', '听感详述与适用场景'));
      if (s.description) det.append(make('p', s.description));
      if (s.suggestedScenes?.length) {
        const ul = make('ul', '');
        for (const sc of s.suggestedScenes) ul.append(make('li', sc));
        det.append(ul);
      }
      info.append(det);
    }
    pick.onclick = () => pickReference(s);
    item.append(playButton(s), info, pick);
    el('list').append(item);
  }
  syncPlay();
}
function pickReference(s) {
  if (browse) {
    stack.length = 0;
    browseQuery = el('q').value;
  } else if (ref.id !== s.id) {
    stack.push({ ref, adjustments, limit, query: el('q').value, open: el('tuning').open });
  }
  el('q').value = similarQuery = '';
  reference(s);
  window.scrollTo(0, 0);
}
function switchMode(next) {
  if (next === browse) return;
  if (browse) browseQuery = el('q').value;
  else similarQuery = el('q').value;
  browse = next;
  el('q').value = browse ? browseQuery : similarQuery;
  limit = 10;
  render();
}
el('browse').onclick = () => switchMode(true);
el('similar').onclick = () => {
  const id = el('q').value.normalize('NFKC').trim();
  if (ids.has(id)) pickReference(engine.describe(id));
  else switchMode(false);
};
el('back').onclick = () => {
  if (stack.length) {
    const state = stack.pop();
    el('q').value = similarQuery = state.query;
    reference(state.ref, state);
  }
};
el('reset').onclick = () => reference(ref, { open: true });
el('clearAll').onclick = () => {
  el('q').value = '';
  limit = 10;
  if (!browse) reference(ref);
  else render();
};
el('more').onclick = () => {
  limit += 20;
  render();
};
el('q').oninput = () => {
  limit = 10;
  render();
};
for (const btn of document.querySelectorAll('.examples button')) {
  btn.onclick = () => {
    switchMode(true);
    el('q').value = btn.textContent;
    limit = 10;
    render();
  };
}
const linkedID = new URLSearchParams(location.search).get('id');
if (ids.has(linkedID)) el('q').value = linkedID;
reference(ids.has(linkedID) ? engine.describe(linkedID) : ref, { init: true });
browse = true;
render();
