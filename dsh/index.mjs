import { readFileSync } from 'node:fs';
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools';
import { find } from '../skills/miliastra-sfx-search/scripts/find.mjs';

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
    description:
      description + ' 从自然语言提取少量必需关键词放入 query，偏好放入 prefer。返回编号、时长和试听链接。',
    parameters: {
      query: {
        type: 'string',
        description: '中文关键词、用途或精确编号。空格表示同时匹配，减号排除。例：脚步 -金属',
      },
      referenceId: {
        type: 'string',
        description: '按编号查找相似音效，排除参照本身。与 query 至少提供一项。',
      },
      prefer: {
        type: 'array',
        items: { type: 'string' },
        description: '优先匹配的词，例如清脆、明亮。不作为硬过滤。',
      },
      maxMs: { type: 'number', description: '整段音效最长毫秒数' },
      limit: { type: 'number', description: '返回数量，1 至 20 的整数，默认 5' },
    },
    output: {
      schema: { type: 'json' },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    isConcurrencySafe: () => true,
    async execute(args) {
      try {
        return find(args);
      } catch (e) {
        throw new ToolArgsError([e.message]);
      }
    },
  });
  ctx.tools.register(Object.assign(tool, { host: 'independent' }));
}
