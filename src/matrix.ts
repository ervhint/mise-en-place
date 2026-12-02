// The CRUD matrix, worked out from what was learned on every request (never stored).
import type { Learned, Letter, Matrix } from './types';

const order: Letter[] = ['C', 'R', 'U', 'D'];

// Functions as rows (in the order given), tables as columns, letters in C, R, U, D order; plus the gaps and the data dictionary.
// Each function comes with its id ("<pageId>/<name>"), so two docs with the same function name stay apart (Shapes S2).
export function buildMatrix(learned: (Learned & { id: string })[]): Matrix {
  const entities = [...new Set(learned.flatMap((l) => l.rows.map((r) => r.entity)))];
  const grid: Matrix['grid'] = {};
  for (const l of learned) {
    grid[l.id] = {};
    for (const e of entities) {
      const have = new Set(l.rows.filter((r) => r.entity === e).flatMap((r) => r.letters));
      grid[l.id][e] = order.filter((x) => have.has(x));
    }
  }
  const gaps = Object.fromEntries(
    entities.map((e) => {
      const have = new Set(learned.flatMap((l) => grid[l.id][e]));
      return [e, order.filter((x) => !have.has(x))];
    }),
  );
  const dictionary: Matrix['dictionary'] = [];
  for (const e of entities) {
    for (const l of learned) {
      for (const r of l.rows.filter((x) => x.entity === e)) {
        let d = dictionary.find((x) => x.entity === e && x.field === r.field);
        if (!d) dictionary.push((d = { entity: e, field: r.field, aliases: [], usedBy: [] }));
        if (r.alias && !d.aliases.includes(r.alias)) d.aliases.push(r.alias);
        d.usedBy.push({ id: l.id, fn: l.fn, letters: order.filter((x) => r.letters.includes(x)) });
      }
    }
  }
  return { fns: learned.map((l) => l.id), names: Object.fromEntries(learned.map((l) => [l.id, l.fn])), entities, grid, gaps, dictionary };
}
