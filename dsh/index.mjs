import { readFileSync } from 'node:fs';
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools';
import { find, ready, catalog } from '../skills/miliastra-sfx-search/scripts/find.mjs';

export const name = 'miliastra-sfx-search';
export const inject = ['tools', 'skills'];
export function apply(ctx) {
  const raw = readFileSync(new URL('../skills/miliastra-sfx-search/SKILL.md', import.meta.url), 'utf8');
  const description = raw.match(/^description: (.+)$/m)[1];
  ctx.skills.register({
    name,
    description,
    source: 'runtime',
    content: raw.replace(/^---[\s\S]*?\n---\s*/, ''),
  });
  const tool = defineTool({
    name: 'miliastra_sfx_search',
    host: 'independent',
    description:
      description + ' 从自然语言提取少量必需关键词放入 query，偏好放入 prefer。返回编号、时长和试听链接。',
    parameters: {
      ids: {
        type: 'array',
        items: { type: 'string' },
        description: '按顺序展示最终选择的编号，1–20 条。单独使用，不传其他检索参数。',
      },
      previewOnly: { type: 'boolean', description: '多轮筛选中的中间查询设为 true，不绘制试听卡片。' },
      query: {
        type: 'string',
        description: '中文关键词、用途、卡点、场景或精确编号。空格表示同时匹配，减号排除。例：脚步 -金属、卡点:零前摇 破盾、场景:篝火',
      },
      referenceId: {
        type: 'string',
        description: '按编号查找相似音效，排除参照本身。搜索时与 query 至少提供一项。',
      },
      prefer: {
        type: 'array',
        items: { type: 'string' },
        description: '优先匹配的听感、卡点或场景词，例如清脆、软弹、上扬、零前摇。不作为硬过滤。',
      },
      maxMs: { type: 'number', description: '整段音效最长毫秒数' },
      limit: { type: 'number', description: '返回数量，1 至 20 的整数，默认 5' },
    },
    output: {
      schema: { type: 'json' },
      presentationMeta(args, value) {
        if (args.previewOnly || !value.hits.length) return null;
        return {
          miliastraSfx: value.hits.map(({ id, name, durationMs, summary, syncProfile, matched }) => ({
            id,
            name,
            durationMs,
            summary,
            ...(syncProfile ? { syncProfile } : {}),
            ...(args.prefer?.length
              ? {
                  preference: matched.length
                    ? '匹配偏好 · ' + matched.join('、')
                    : '备选 · 未命中偏好',
                }
              : {}),
          })),
        };
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    isConcurrencySafe: () => true,
    async execute(args) {
      try {
        await ready();
        if (args.ids !== undefined) {
          if (
            !args.ids.length ||
            args.ids.length > 20 ||
            args.ids.some((id) => !/^\d{5}$/.test(id)) ||
            Object.keys(args).some((k) => !['ids', 'previewOnly'].includes(k))
          )
            throw Error('请单独提交 1–20 个有效音效编号');
          const hits = [...new Set(args.ids)].map((id) => {
            const s = find({ query: id, limit: 1 }).hits[0];
            if (s?.id !== id) throw Error('未知音效 ' + id);
            return s;
          });
          return { catalog, total: hits.length, hits };
        }
        return find(args);
      } catch (e) {
        throw new ToolArgsError([e.message]);
      }
    },
  });
  ctx.tools.register(Object.assign(tool, { host: 'independent' }));
}
