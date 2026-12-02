// T-0.2, T-3.11: the CRUD matrix, from what was learned. Each test makes its own small example (never the prepared sample docs).
import { describe, expect, it } from 'vitest';
import { buildMatrix } from '../src/matrix';
import type { Learned } from '../src/types';

// A function is known by its page and its name (Shapes S2): the id is "<page>/<name>".
const fn = (page: string, name: string, rows: Learned['rows']) => ({ id: `${page}/${name}`, fn: name, tickets: [], rows });

const learned = [
  fn('p1', 'Add customer', [
    { entity: 'Customer', field: 'Name', letters: ['C'] },
    { entity: 'Customer', field: 'Email', letters: ['C'] },
  ]),
  fn('p2', 'Send invoice', [
    { entity: 'Invoice', field: 'Total', letters: ['U', 'C'] },
    { entity: 'Customer', field: 'Email', letters: ['R'], alias: 'contact address' },
  ]),
  fn('p3', 'Close account', [{ entity: 'Customer', field: '', letters: ['D', 'R'] }]),
];
const m = buildMatrix(learned);

describe('buildMatrix', () => {
  it('gives each function its letters per table, in C R U D order, in the order it was given', () => {
    expect(m.fns).toEqual(['p1/Add customer', 'p2/Send invoice', 'p3/Close account']);
    expect(m.grid).toEqual({
      'p1/Add customer': { Customer: ['C'], Invoice: [] },
      'p2/Send invoice': { Customer: ['R'], Invoice: ['C', 'U'] },
      'p3/Close account': { Customer: ['R', 'D'], Invoice: [] },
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
        { id: 'p1/Add customer', fn: 'Add customer', letters: ['C'] },
        { id: 'p2/Send invoice', fn: 'Send invoice', letters: ['R'] },
      ],
    });
  });

  it('keeps a table-level row as a field with no name (T-3.8)', () => {
    expect(m.dictionary.find((d) => d.usedBy.some((u) => u.fn === 'Close account'))).toMatchObject({ entity: 'Customer', field: '' });
  });

  it('keeps two functions with the same name from two docs apart (T-3.11)', () => {
    const two = buildMatrix([
      fn('p1', 'Search', [{ entity: 'Book', field: 'Title', letters: ['R'] }]),
      fn('p2', 'Search', [{ entity: 'Member', field: 'Name', letters: ['R'] }]),
    ]);
    expect(two.fns).toEqual(['p1/Search', 'p2/Search']);
    expect(two.names).toEqual({ 'p1/Search': 'Search', 'p2/Search': 'Search' });
    expect(two.grid['p1/Search']).toEqual({ Book: ['R'], Member: [] });
    expect(two.grid['p2/Search']).toEqual({ Book: [], Member: ['R'] });
    expect(two.dictionary.map((d) => d.usedBy[0].id)).toEqual(['p1/Search', 'p2/Search']);
  });

  it('is empty when nothing is learned', () => {
    expect(buildMatrix([])).toEqual({ fns: [], names: {}, entities: [], grid: {}, gaps: {}, dictionary: [] });
  });
});
