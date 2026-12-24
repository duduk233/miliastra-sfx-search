export type SoundTags = Record<
  'source' | 'action' | 'material' | 'onomatopoeia' | 'timbre' | 'emotion' | 'style' | 'uses',
  string[]
>;

const fields = new Map<string, keyof SoundTags>([
  ['情绪', 'emotion'],
  ['风格', 'style'],
  ['材质', 'material'],
  ['动作', 'action'],
  ['声源', 'source'],
  ['拟声', 'onomatopoeia'],
  ['拟声词', 'onomatopoeia'],
  ['听感', 'timbre'],
  ['用途', 'uses'],
  ['use', 'uses'],
]);
const normalize = (s: string) => s.normalize('NFKC').toLowerCase();

/** Space-separated terms are conjunctive. Plain terms include suggested uses. */
export function soundQuery(input: string) {
  const terms = normalize(input)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const exclude = token.startsWith('-') && token.length > 1;
      const term = exclude ? token.slice(1) : token;
      const colon = term.indexOf(':');
      const field = colon > 0 && colon < term.length - 1 ? fields.get(term.slice(0, colon)) : undefined;
      return { exclude, field, value: field ? term.slice(colon + 1) : term };
    });
  return (name: string, id: string, facts = '', associations = '', suggestions = '', tags?: SoundTags) => {
    if (!terms.length) return true;
    const text = normalize([name, id, facts, associations, suggestions].join('\n'));
    return terms.every(({ exclude, field, value }) => {
      const target = !field
        ? text
        : normalize(field === 'uses' ? suggestions : tags?.[field].join('\n') ?? '');
      return target.includes(value) !== exclude;
    });
  };
}
