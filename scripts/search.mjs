import { createEngine } from '../src/engine.ts';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const rows = require('../data/sound-v2.json');
const extras = require('../data/acoustic.json');
const engine = createEngine(rows, extras);
const request = JSON.parse(process.argv[2] || '{"referenceId":"50208","limit":5}');
const { total, hits, expanded } = engine.search(request);
const priority = Object.keys(request.adjustments || {});
console.log(
  JSON.stringify(
    {
      total,
      expanded,
      hits: hits.map(({ sound: s, changes }) => ({
        id: s.id,
        name: s.name,
        summary: s.summary,
        changes: changes
          .sort((a, b) => Number(priority.includes(b.key)) - Number(priority.includes(a.key)))
          .slice(0, Math.max(3, priority.length)),
      })),
    },
    null,
    2
  )
);
