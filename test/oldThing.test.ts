// U10: the other ready docs that still say the old thing (AC-10.1, T-10.1). Each test makes up its own small project.
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import { worker } from '../src/index';
import { linesNaming } from '../src/checkEdit';
import * as store from '../src/store';
import type { Learned } from '../src/types';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;
const tool = (name: string, args: object) =>
  ({ choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't', type: 'function', function: { name, arguments: args } }] } }], usage: { input_tokens: 1000, output_tokens: 100 } }) as never;
const fn = (name: string, rows: Learned['rows']): Learned => ({ fn: name, tickets: [], rows });

// Each page names itself; only some of its lines mention the order total (or its other name, "grand sum").
const titles: Record<string, string> = { p1: 'Orders', p2: 'Invoices', p3: 'Customers', p4: 'Refunds', x1: 'Elsewhere' };
const bodyOf = (title: string) =>
  `<h2>Rules in ${title}</h2><p>In ${title}, the total is without tax.</p><p>${title} has unrelated words.</p>` +
  `<ul><li><p>${title}: the grand sum is rounded.</p></li></ul><table><tbody><tr><td><p>Total</p></td><td><p>${title} net</p></td></tr><tr><td><p>Note</p></td><td><p>${title} free text</p></td></tr></tbody></table>`;
let bodies: Record<string, string> = {};
const confluence = () =>
  vi.mocked(api.asApp().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    const id = u.match(/pages\/(\w+)/)![1];
    if (!titles[id]) return { ok: false, status: 404 } as never;
    const v = Number(u.match(/version=(\d+)/)?.[1] ?? 3);
    return ok({ title: titles[id], spaceId: id === 'x1' ? 'other' : 's1', version: { number: v }, body: { storage: { value: bodies[id] ?? bodyOf(titles[id]) } } });
  });

const total = (letters: Learned['rows'][0]['letters']) => [{ entity: 'Order', field: 'Total', letters, alias: 'grand sum' }];
async function project() {
  bodies = {};
  const edit = { title: 'Orders', fromVersion: 2, toVersion: 3, editedBy: 'Ann', editedAt: '2026-12-04T10:00:00.000Z' };
  await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Orders', state: 'review', readyVersion: 2, fns: [fn('Place order', total(['C']))], edit });
  await store.putPage({ pageId: 'p2', spaceId: 's1', title: 'Invoices', state: 'ready', readyVersion: 1, fns: [fn('Send invoice', total(['R'])), fn('Print invoice', total(['R']))] });
  await store.putPage({ pageId: 'p3', spaceId: 's1', title: 'Customers', state: 'ready', readyVersion: 1, fns: [fn('Add customer', [{ entity: 'Customer', field: 'Email', letters: ['C'] }])] });
  await store.putPage({ pageId: 'p4', spaceId: 's1', title: 'Refunds', state: 'writing', fns: [fn('Refund', total(['U']))] });
  await store.putPage({ pageId: 'x1', spaceId: 'other', title: 'Elsewhere', state: 'ready', readyVersion: 1, fns: [fn('Other total', total(['R']))] });
}
const changed = tool('save_change', {
  headline: 'Totals now include tax.',
  changes: [{ table: 'Order', field: 'Total', item: 'Rule', before: 'Without tax', after: 'With tax', kind: 'Changed' }],
  functions: [{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }],
});
const impact = (places: object[] = []) => tool('save_impact', { affected: [{ id: 'p1/Place order', line: 'Its total changes.', check: 'Totals.' }], maybe: [], places });
const run = () => worker({ body: { pageId: 'p1', kind: 'change' } });
const secondPrompt = () => JSON.stringify(vi.mocked(chat).mock.calls[1][0]);

describe('the lines of a doc that name the changed field', () => {
  it('keeps each paragraph, list line and table row that names it (any case, any of its names), under its heading', () => {
    expect(linesNaming(bodyOf('Invoices'), ['total', 'Grand Sum'])).toEqual([
      'Rules in Invoices: In Invoices, the total is without tax.',
      'Rules in Invoices: Invoices: the grand sum is rounded.',
      'Rules in Invoices: Total | Invoices net',
    ]);
    expect(linesNaming('<p>Nothing here &amp; there</p>', ['total'])).toEqual([]);
  });
});

describe('places that still say the old thing (T-10.1)', () => {
  it('the second AI call gets only the lines that name the field, from the other ready docs of the affected functions, and the draft keeps the places', async () => {
    await project();
    confluence();
    vi.mocked(chat)
      .mockResolvedValueOnce(changed)
      .mockResolvedValueOnce(
        impact([
          { pageId: 'p2', where: 'Rules', says: 'The total is without tax.', fix: 'Say the total includes tax.' },
          { pageId: 'p3', where: 'x', says: 'x', fix: 'x' }, // not a doc it was given: dropped
          { pageId: 'p2', where: 'Empty', says: '', fix: 'x' }, // says nothing: dropped
        ]),
      );
    await run();

    expect(chat).toHaveBeenCalledTimes(2); // no extra AI call
    const second = secondPrompt();
    expect(second.match(/In Invoices, the total is without tax/g)).toHaveLength(1); // two affected functions, one doc, once
    expect(second).toContain('the grand sum is rounded'); // found by its other name
    expect(second).not.toContain('Invoices has unrelated words'); // only the lines that name it
    expect(second).not.toContain('Invoices free text');
    for (const other of ['Customers', 'Refunds', 'Elsewhere', 'In Orders']) expect(second).not.toContain(other); // not affected, Writing, another project, the edited doc

    const d = (await store.getPage('p1'))?.draft;
    expect(d?.places).toEqual([{ pageId: 'p2', title: 'Invoices', where: 'Rules', says: 'The total is without tax.', fix: 'Say the total includes tax.' }]);
    expect(d?.placesOf).toBeUndefined(); // every doc was read
  });

  it('a doc Confluence cannot give is skipped: the check still finishes', async () => {
    await project();
    confluence();
    delete titles.p2;
    try {
      vi.mocked(chat).mockResolvedValueOnce(changed).mockResolvedValueOnce(impact([{ pageId: 'p2', where: 'x', says: 'x', fix: 'x' }]));
      await run();
    } finally {
      titles.p2 = 'Invoices';
    }
    const rec = await store.getPage('p1');
    expect(rec?.state).toBe('review');
    expect(rec?.draft?.places).toBeUndefined(); // nothing could be read
  });

  it('read and nothing found is an empty list; a doc with no line naming the field is read but sends nothing', async () => {
    await project();
    confluence();
    bodies.p2 = '<p>Nothing about it here.</p>';
    vi.mocked(chat).mockResolvedValueOnce(changed).mockResolvedValueOnce(impact());
    await run();
    expect(secondPrompt()).not.toContain('Nothing about it here');
    expect((await store.getPage('p1'))?.draft?.places).toEqual([]);
  });

  it('no affected function in another doc: nothing is read and there is no list', async () => {
    await project();
    confluence();
    await store.putPage({ pageId: 'p2', spaceId: 's1', title: 'Invoices', state: 'ready', readyVersion: 1, fns: [fn('Send invoice', [{ entity: 'Customer', field: 'Email', letters: ['R'] }])] });
    vi.mocked(chat).mockResolvedValueOnce(changed).mockResolvedValueOnce(impact());
    await run();
    expect(secondPrompt()).not.toContain('Invoices');
    expect((await store.getPage('p1'))?.draft?.places).toBeUndefined();
  });

  it('over 40,000 characters of lines: the docs with the most affected functions go first, then A to Z, and the draft says how many were read', async () => {
    await project();
    confluence();
    const long = (title: string) => `<p>${title}: the total is ${'x'.repeat(15000)}</p>`;
    for (const [id, title, n] of [['d1', 'Zeta', 2], ['d2', 'Alpha', 1], ['d3', 'Beta', 1], ['d4', 'Gamma', 1]] as const) {
      titles[id] = title;
      bodies[id] = long(title);
      await store.putPage({ pageId: id, spaceId: 's1', title, state: 'ready', readyVersion: 1, fns: Array.from({ length: n }, (_, i) => fn(`F${i}`, total(['R']))) });
    }
    await store.putPage({ pageId: 'p2', spaceId: 's1', title: 'Invoices', state: 'writing' }); // out of the way
    vi.mocked(chat).mockResolvedValueOnce(changed).mockResolvedValueOnce(impact());
    await run();
    const second = secondPrompt();
    expect(second).toContain('Zeta: the total'); // 2 affected functions: first
    expect(second).toContain('Alpha: the total');
    expect(second).not.toContain('Beta: the total'); // would pass 40,000
    expect(second).not.toContain('Gamma: the total');
    expect((await store.getPage('p1'))?.draft?.placesOf).toBe(4);
    expect((await store.getPage('p1'))?.draft?.placesRead).toBe(2);
  });
});
