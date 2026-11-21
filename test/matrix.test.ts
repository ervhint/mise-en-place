// T-0.2: the CRUD matrix, from what was learned. Each test makes its own small example (never the prepared sample docs).
import { describe, expect, it } from 'vitest';
import { buildMatrix } from '../src/mock';
import type { Learned } from '../src/types';

const fn = (name: string, rows: Learned['rows']): Learned => ({ fn: name, ticket: null, rows });

const learned = [
  fn('Add customer', [
    { entity: 'Customer', field: 'Name', letters: ['C'] },
    { entity: 'Customer', field: 'Email', letters: ['C'] },
  ]),
  fn('Send invoice', [
    { entity: 'Invoice', field: 'Total', letters: ['U', 'C'] },
    { entity: 'Customer', field: 'Email', letters: ['R'], alias: 'contact address' },
  ]),
  fn('Close account', [{ entity: 'Customer', field: '', letters: ['D', 'R'] }]),
];
const m = buildMatrix(learned);

describe('buildMatrix', () => {
  it('gives each function its letters per table, in C R U D order', () => {
    expect(m.grid).toEqual({
      'Add customer': { Customer: ['C'], Invoice: [] },
      'Send invoice': { Customer: ['R'], Invoice: ['C', 'U'] },
      'Close account': { Customer: ['R', 'D'], Invoice: [] },
    });
  });

  it('finds the gaps: the letters no function does on a table', () => {
    expect(m.gaps).toEqual({ Customer: ['U'], Invoice: ['R', 'D'] });
  });

  it('lists each field once, with its other names and who uses it', () => {
    expect(m.dictionary.find((d) => d.field === 'Email')).toEqual({
      entity: 'Customer',
      field: 'Email',
      aliases: ['contact address'],
      usedBy: [
        { fn: 'Add customer', letters: ['C'] },
        { fn: 'Send invoice', letters: ['R'] },
      ],
    });
  });

  it('is empty when nothing is learned', () => {
    expect(buildMatrix([])).toEqual({ fns: [], entities: [], grid: {}, gaps: {}, dictionary: [] });
  });
});
