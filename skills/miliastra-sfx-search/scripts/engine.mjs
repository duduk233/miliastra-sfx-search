// Generated from src by scripts/build-skill.mjs
const fields = new Map([
    [
        '情绪',
        'emotion'
    ],
    [
        '风格',
        'style'
    ],
    [
        '材质',
        'material'
    ],
    [
        '动作',
        'action'
    ],
    [
        '声源',
        'source'
    ],
    [
        '拟声',
        'onomatopoeia'
    ],
    [
        '拟声词',
        'onomatopoeia'
    ],
    [
        '听感',
        'timbre'
    ],
    [
        '用途',
        'uses'
    ],
    [
        'use',
        'uses'
    ],
    [
        '场景',
        'scenes'
    ],
    [
        'scene',
        'scenes'
    ],
    [
        '卡点',
        'sync'
    ],
    [
        'sync',
        'sync'
    ]
]);
const normalize = (s)=>s.normalize('NFKC').toLowerCase();
export function soundQuery(input) {
    const terms = normalize(input).trim().split(/\s+/).filter(Boolean).map((token)=>{
        const exclude = token.startsWith('-') && token.length > 1;
        const term = exclude ? token.slice(1) : token;
        const colon = term.indexOf(':');
        const field = colon > 0 && colon < term.length - 1 ? fields.get(term.slice(0, colon)) : undefined;
        return {
            exclude,
            field,
            value: field ? term.slice(colon + 1) : term
        };
    });
    return (name, id, facts = '', associations = '', suggestions = '', tags, extra)=>{
        if (!terms.length) return true;
        const text = normalize([
            name,
            id,
            facts,
            associations,
            suggestions
        ].join('\n'));
        return terms.every(({ exclude, field, value })=>{
            const target = !field ? text : normalize(field === 'uses' ? suggestions : field === 'scenes' ? extra?.scenes ?? '' : field === 'sync' ? extra?.sync ?? '' : tags?.[field].join('\n') ?? '');
            return target.includes(value) !== exclude;
        });
    };
}


export const axes = {
    brightness: [
        '低沉',
        '明亮'
    ],
    weight: [
        '轻薄',
        '厚重'
    ],
    sharpness: [
        '柔和',
        '尖锐'
    ],
    impact: [
        '轻微',
        '强劲'
    ],
    elasticity: [
        '硬直',
        '弹性'
    ],
    density: [
        '稀疏',
        '密集'
    ],
    attack: [
        '起音快',
        '起音慢'
    ],
    tail: [
        '尾音短',
        '尾音长'
    ],
    duration: [
        '短促',
        '悠长'
    ]
};
const keys = Object.keys(axes);
const clamp = (x)=>Math.max(0, Math.min(1, x));
const logScale = (x, unit, max)=>clamp(Math.log1p(x / unit) / Math.log1p(max / unit));
const overlap = (a, b)=>a.some((x)=>b.includes(x));
function prepare(row, extra) {
    if (!extra) throw Error('缺少波形数据 ' + row.id);
    const { acousticMetrics: m, perception: p, tags } = row;
    const { uses, ...facts } = tags;
    const values = {
        brightness: logScale(m.centroidHz, 500, 6000),
        weight: Math.sqrt(m.bandPercent[0] / 100),
        sharpness: Math.sqrt(m.bandPercent[2] / 100),
        impact: clamp((extra.crestDb - 6) / 22),
        elasticity: (p.elasticity - 1) / 4,
        density: clamp(extra.density / 10),
        attack: logScale(extra.attackMs, 10, 1000),
        tail: logScale(extra.tailMs, 20, 2000),
        duration: logScale(m.activeSpanMs, 100, 30000)
    };
    const acoustic = [
        Math.sqrt(extra.flatness),
        extra.endEnergy,
        ...m.bandPercent.map((x)=>x / 100),
        values.duration,
        values.attack,
        values.tail,
        values.density
    ];
    const syncProfile = row.syncProfile ?? '';
    const suggestedScenes = row.suggestedScenes ?? [];
    const text = [
        row.summary,
        row.description,
        syncProfile,
        ...Object.values(facts).flat()
    ].join(' ');
    return {
        ...row,
        syncProfile,
        suggestedScenes,
        extra,
        values,
        acoustic,
        text
    };
}
function distance(a, b) {
    const ear = keys.reduce((sum, k)=>sum + Math.abs(a.values[k] - b.values[k]), 0) / keys.length;
    const wave = a.acoustic.reduce((sum, x, i)=>sum + Math.abs(x - b.acoustic[i]), 0) / a.acoustic.length;
    const family = (s)=>s.name.replace(/_\d+$/, '');
    const affinity = (family(a) === family(b) ? 0.28 : 0) + (a.category === b.category ? 0.12 : 0) + (overlap(a.tags.source, b.tags.source) ? 0.2 : 0) + (overlap(a.tags.action, b.tags.action) ? 0.18 : 0) + (overlap(a.tags.material, b.tags.material) ? 0.08 : 0) + (overlap(a.tags.uses, b.tags.uses) ? 0.08 : 0) + (overlap(a.tags.style, b.tags.style) ? 0.03 : 0) + (overlap(a.tags.emotion, b.tags.emotion) ? 0.03 : 0);
    return 0.4 * ear + 0.25 * wave + 0.35 * (1 - affinity);
}
const aliases = new Map([
    [
        '开门',
        '用途:开关门'
    ],
    [
        '关门',
        '用途:开关门'
    ],
    [
        '足音',
        '脚步'
    ],
    [
        '金属撞击',
        '金属 碰撞'
    ],
    [
        '挥剑',
        '剑 挥'
    ],
    [
        '拔剑',
        '武器 拿出'
    ],
    [
        '收剑',
        '武器 收起'
    ],
    [
        '下雨',
        '雨声'
    ],
    [
        '打雷',
        '雷声'
    ],
    [
        '玻璃破碎',
        '玻璃 碎裂'
    ],
    [
        '玻璃碎裂',
        '玻璃 碎裂'
    ],
    [
        '碎玻璃',
        '玻璃 碎裂'
    ],
    [
        '开箱',
        '用途:开宝箱'
    ],
    [
        '按键',
        '按钮'
    ],
    [
        '点击按钮',
        '按钮'
    ],
    [
        '飞箭',
        '弓箭'
    ],
    [
        '清脆的按钮点击声',
        '清脆 按钮'
    ],
    [
        '打碎玻璃',
        '玻璃 碎裂'
    ]
]);
function expand(text) {
    return text.normalize('NFKC').trim().split(/\s+/).map((w, i, words)=>w === '撞击' && words.includes('金属') ? '碰撞' : aliases.get(w) ?? w).join(' ');
}
function relevance(s, words) {
    const compound = words.length > 1 && s.associations.includes(words.join(''));
    let score = compound ? 10 : 0;
    if (compound && s.summary.includes(words.at(-1))) score += 4;
    for (const w of words){
        if (w === s.id) score += 100;
        else if (s.name.split('_').includes(w)) score += 8;
        else if (s.name.includes(w)) score += 6;
        else if ([
            ...s.tags.source,
            ...s.tags.action,
            ...s.tags.material,
            ...s.tags.onomatopoeia
        ].includes(w)) score += 4;
        else if (s.summary.includes(w)) score += 2;
        else if (s.tags.uses.includes(w) || s.description.includes(w) || s.syncProfile.includes(w) || s.associations.some((a)=>a.includes(w))) score += 1;
    }
    return score;
}
export function createEngine(rows, extras) {
    const sounds = rows.map((r)=>prepare(r, extras[r.id]));
    const index = new Map(sounds.map((s)=>[
            s.id,
            s
        ]));
    function describe(id) {
        const sound = index.get(String(id));
        if (!sound) throw Error('未知音效 ' + id);
        return sound;
    }
    function search({ query = '', referenceId, adjustments = {}, target = {}, limit = 12 } = {}) {
        const base = referenceId === undefined ? undefined : describe(referenceId);
        const expanded = expand(query);
        const match = soundQuery(expanded);
        const words = expanded.split(' ').filter((w)=>w && !w.startsWith('-') && !w.includes(':'));
        const requests = [
            ...new Set([
                ...Object.keys(target),
                ...Object.keys(adjustments)
            ])
        ].map((key)=>{
            if (!Object.hasOwn(axes, key)) throw Error('未知维度 ' + key);
            const k = key, delta = adjustments[k], goal = target[k];
            if (delta !== undefined && (!base || goal !== undefined || !Number.isFinite(delta) || Math.abs(delta) > 100)) throw Error('相对调整需要参照，且不能与同维度目标冲突');
            if (goal !== undefined && (!Number.isFinite(goal) || goal < 0 || goal > 100)) throw Error('目标超出范围');
            const start = base?.values[k] ?? 0;
            return {
                k,
                start,
                dir: Math.sign(delta ?? 0),
                end: goal === undefined ? clamp(start + (delta ?? 0) / 100) : goal / 100
            };
        });
        const result = [];
        for (const s of sounds){
            if (s === base || !match(s.name, s.id, s.text, s.associations.join(' '), s.tags.uses.join(' '), s.tags, {
                scenes: s.suggestedScenes.join('\n'),
                sync: s.syncProfile
            })) continue;
            if (requests.some(({ k, start, dir })=>dir && (s.values[k] - start) * dir < 0.01)) continue;
            const diff = requests.reduce((sum, { k, end })=>sum + Math.abs(s.values[k] - end), 0) / (requests.length || 1);
            const cost = (base ? distance(base, s) : 0) + (requests.length ? 0.55 * diff : 0);
            const changes = base ? keys.map((k)=>({
                    key: k,
                    delta: Math.round((s.values[k] - base.values[k]) * 100)
                })).filter((x)=>x.delta).sort((a, b)=>Math.abs(b.delta) - Math.abs(a.delta)) : [];
            result.push({
                sound: s,
                cost,
                changes,
                rank: !base && !requests.length ? relevance(s, words) : 0
            });
        }
        result.sort((a, b)=>a.cost - b.cost || b.rank - a.rank || a.sound.id.localeCompare(b.sound.id));
        return {
            expanded,
            total: result.length,
            hits: result.slice(0, limit)
        };
    }
    return {
        describe,
        search
    };
}
