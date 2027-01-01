// DSH supplies React to browser modules. Audio is requested only on user action.
window.__ModuleLoader__.load({
  id: 'dsh-plugin-miliastra-sfx-search',
  factory(require) {
    const React = require('react'),
      h = React.createElement;
    const kind = 'miliastra-sfx-results';
    let active;
    function validItems(raw) {
      if (!Array.isArray(raw)) return null;
      const items = raw
        .filter(
          (s) =>
            typeof s?.id === 'string' &&
            /^\d{5}$/.test(s.id) &&
            typeof s.name === 'string' &&
            typeof s.summary === 'string' &&
            Number.isFinite(s.durationMs)
        )
        .slice(0, 20);
      return items.length ? items : null;
    }
    function snapshot(event) {
      const { turn, meta, message } = event?.data ?? {};
      if (
        event?.type !== 'tool/result' ||
        (event.surfaceOp !== undefined && event.surfaceOp !== 'append') ||
        message?.isError === true ||
        !Number.isSafeInteger(turn) ||
        turn < 0
      )
        return null;
      const items = validItems(meta?.miliastraSfx);
      return items ? { turn, items } : null;
    }
    function selectTurnRaw(chat, turnNumber) {
      if (!Number.isSafeInteger(turnNumber) || turnNumber < 0) return null;
      const keys = chat?.locations?.getTurn?.(turnNumber);
      if (!Array.isArray(keys) || !keys.length) return null;
      let bestSeq = -Infinity,
        best = null;
      const walk = (block) => {
        if (!block || typeof block !== 'object') return;
        if (block.kind === 'tool-result' && !block.isError && validItems(block.meta?.miliastraSfx)) {
          const seq = Number.isFinite(block.seq) ? block.seq : 0;
          if (seq >= bestSeq) {
            bestSeq = seq;
            best = block.meta.miliastraSfx;
          }
        }
        if (Array.isArray(block.subCalls)) {
          for (const sub of block.subCalls) walk(sub);
        }
      };
      for (const key of keys) {
        const node = chat?.nodes?.get?.(key);
        if (node?.kind === 'tool-call') walk(node.data?.root);
      }
      return best;
    }
    const events = {
      kind,
      match(event) {
        const state = snapshot(event);
        return state ? { id: String(state.turn), role: 'start' } : null;
      },
      start(_, match) {
        return snapshot(match.event);
      },
      update(ctx, match) {
        return snapshot(match.event) ?? ctx.state;
      },
      buildLocationData({ state }, scope) {
        return scope === 'turn' && state
          ? { kind: 'turn', turn: state.turn, key: kind, value: state.items }
          : null;
      },
    };
    function Preview({ item }) {
      const [label, setLabel] = React.useState('复制编号');
      const { id, name, summary, durationMs } = item;
      const copy = async () => {
        try {
          await navigator.clipboard.writeText(id);
          setLabel('已复制');
        } catch {
          setLabel('请选中左侧编号复制');
        }
      };
      return h(
        'article',
        { style: { border: '1px solid #85958b55', borderRadius: 12, padding: 12, minWidth: 0 } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
          h(
            'a',
            {
              href: 'https://audio.070077.xyz/?id=' + id,
              target: '_blank',
              rel: 'noreferrer',
              style: { color: 'inherit', userSelect: 'text' },
            },
            id
          ),
          h('small', null, (durationMs / 1000).toFixed(2) + ' 秒'),
          h(
            'button',
            {
              type: 'button',
              onClick: copy,
              style: { marginLeft: 'auto', fontSize: 12, color: 'inherit', cursor: 'pointer' },
            },
            label
          )
        ),
        typeof item.preference === 'string'
          ? h('small', { style: { display: 'block', marginTop: 6 } }, item.preference)
          : null,
        h('strong', { style: { display: 'block', overflowWrap: 'anywhere', margin: '5px 0' } }, name),
        h('div', { style: { fontSize: 13, opacity: 0.85, marginBottom: item.syncProfile ? 4 : 8 } }, summary),
        typeof item.syncProfile === 'string' && item.syncProfile
          ? h('small', { style: { display: 'block', opacity: 0.72, marginBottom: 8 } }, '⏱ ' + item.syncProfile)
          : null,
        h('audio', {
          controls: true,
          preload: 'none',
          src: 'https://oss.070077.xyz/audio/' + id + '.mp3',
          'aria-label': '试听 ' + id,
          onPlay(e) {
            if (active && active !== e.currentTarget) active.pause();
            active = e.currentTarget;
          },
          onPause(e) {
            if (active === e.currentTarget) active = null;
          },
          style: { display: 'block', width: '100%', height: 36 },
        })
      );
    }
    function Tail({ turn, useChat }) {
      const chatRaw =
        typeof useChat === 'function' ? useChat((chat) => selectTurnRaw(chat, turn?.turn)) : null;
      const items = validItems(chatRaw) ?? turn?.data?.get(kind);
      if (turn?.end === undefined || !items?.length) return null;
      return h(
        'section',
        {
          'aria-label': '千星音效试听',
          style: {
            display: 'grid',
            gap: 10,
            gridTemplateColumns: 'repeat(auto-fit,minmax(min(270px,100%),1fr))',
          },
        },
        items.map((item) => h(Preview, { key: item.id, item }))
      );
    }
    return {
      inject: ['slots', 'uiConversation'],
      apply(ctx) {
        ctx.effect(() => ctx.uiConversation.events.register(events), 'Miliastra SFX results');
        ctx.slots.inject('conversation.chat.turnTail', () =>
          ctx.slots.register(
            { name: 'conversation.chat.turnTail', id: kind, locale: kind, inject: () => ({}) },
            Tail
          )
        );
      },
    };
  },
});
