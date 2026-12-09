// U5: an edit to a ready doc is checked with the AI. Each test makes up its own small project (never the prepared sample docs).
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import * as events from '@forge/events';
import { handler } from '../src/resolvers';
import { trigger } from '../src/events';
import { worker } from '../src/index';
import { lookup } from '../src/checkEdit';
import * as store from '../src/store';
import type { Draft, Learned } from '../src/types';

const push = (events as unknown as { push: ReturnType<typeof vi.fn> }).push;
const call = (functionKey: string, payload: object) =>
  handler({ call: { functionKey, payload }, context: { extension: { space: { id: 's1' } } } } as never, {} as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;

// Confluence: page p1 in space s1; its newest version is `newest`; each version's body says which version it is.
const confluence = (newest: number) =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann Editor' }] });
    const v = Number(u.match(/version=(\d+)/)?.[1] ?? newest);
    return ok({ title: 'Orders', spaceId: 's1', version: { number: v, createdAt: '2026-12-08T10:00:00.000Z', authorId: 'a1' }, body: { storage: { value: `<p>Text of version ${v}</p>` } } });
  });

// The AI's answers, one per call, each through its tool.
const tool = (name: string, args: object, usage = { input_tokens: 1000, output_tokens: 100 }) =>
  ({ choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't', type: 'function', function: { name, arguments: args } }] } }], usage }) as never;

const fn = (name: string, rows: Learned['rows'], tickets: string[] = []): Learned => ({ fn: name, tickets, rows });
const order = fn('Place order', [{ entity: 'Order', field: 'Total', letters: ['C'] }], ['SHOP-1']);

// A small project: the edited doc p1 (Place order), and two other learned docs in s1 and one in another space.
async function project() {
  await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Orders', state: 'ready', readyVersion: 2, readyBy: 'Bea Analyst', fns: [order] });
  await store.putPage({ pageId: 'p2', spaceId: 's1', title: 'Invoices', state: 'ready', readyVersion: 1, fns: [fn('Send invoice', [{ entity: 'Order', field: 'Total', letters: ['R', 'U'] }], ['SHOP-2'])] });
  await store.putPage({ pageId: 'p3', spaceId: 's1', title: 'Customers', state: 'ready', readyVersion: 1, fns: [fn('Add customer', [{ entity: 'Customer', field: 'Email', letters: ['C'] }])] });
  await store.putPage({ pageId: 'x1', spaceId: 'other', title: 'Elsewhere', state: 'ready', readyVersion: 1, fns: [fn('Other total', [{ entity: 'Order', field: 'Total', letters: ['R'] }])] });
}

const change = (changes: object[], functions: object[] = [{ name: 'Place order', tickets: ['SHOP-1'], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }]) =>
  tool('save_change', { headline: 'Totals now include tax.', changes, functions });

describe('the lookup (T-5.2, T-5.9)', () => {
  const learned = [
    { ...fn('By name', [{ entity: 'Customer', field: 'Phone', letters: ['R', 'U'] }], ['K-1']), id: 'a/By name' },
    { ...fn('By other name', [{ entity: 'Customer', field: 'Phone', letters: ['R'], alias: 'mobile' }]), id: 'b/By other name' },
    { ...fn('By table', [{ entity: 'Customer', field: '', letters: ['D'] }]), id: 'c/By table' },
    { ...fn('Not using it', [{ entity: 'Customer', field: 'Email', letters: ['R'] }, { entity: 'Order', field: 'Phone', letters: ['R'] }]), id: 'd/Not using it' },
  ];

  it('finds every function that uses the field: by name, by another name, by table; with all its letters', () => {
    expect(lookup(learned, [{ table: 'Customer', field: 'Phone' }])).toEqual([
      { id: 'a/By name', fn: 'By name', tickets: ['K-1'], letters: ['R', 'U'], data: 'Phone' },
      { id: 'b/By other name', fn: 'By other name', tickets: [], letters: ['R'], data: 'Phone', alias: 'mobile' },
      { id: 'c/By table', fn: 'By table', tickets: [], letters: ['D'], data: 'Customer' },
    ]);
  });

  it('finds the field by the other name the doc used, and a whole-table change finds every function on that table', () => {
    expect(lookup(learned, [{ table: 'customer', field: 'Mobile' }]).map((a) => a.fn)).toEqual(['By other name', 'By table']);
    expect(lookup(learned, [{ table: 'Customer', field: '' }]).map((a) => a.fn)).toEqual(['By name', 'By other name', 'By table', 'Not using it']);
  });

  it('finds the same field in a related table: one that another function uses together with the changed table', () => {
    const docs = [
      { ...fn('Pay', [{ entity: 'Invoice', field: 'Zip code', letters: ['C'] }, { entity: 'Address book', field: '', letters: ['R'] }]), id: 'a/Pay' },
      { ...fn('Add an address', [{ entity: 'Address book', field: 'Zip code', letters: ['C'] }], ['K-2']), id: 'b/Add an address' },
      { ...fn('Edit an address', [{ entity: 'Address book', field: 'Zip code', letters: ['R', 'U'], alias: 'postal code' }]), id: 'c/Edit an address' },
      { ...fn('Plan a route', [{ entity: 'Route', field: 'Zip code', letters: ['R'] }]), id: 'd/Plan a route' },
    ];
    expect(lookup(docs, [{ table: 'Invoice', field: 'Zip code' }]).map((a) => [a.fn, a.letters])).toEqual([
      ['Pay', ['C']],
      ['Add an address', ['C']],
      ['Edit an address', ['R', 'U']],
    ]);
    expect(lookup(docs, [{ table: 'Invoice', field: '' }]).map((a) => a.fn)).toEqual(['Pay']);
  });
});

describe('an edit starts a check on the queue', () => {
  it('a ready doc that was edited waits for the check, with the real versions, editor and time', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    const rec = await store.getPage('p1');
    expect(rec).toMatchObject({ state: 'review', edit: { title: 'Orders', fromVersion: 2, toVersion: 3, editedBy: 'Ann Editor', editedAt: '2026-12-08T10:00:00.000Z' } });
    expect(rec?.draft).toBeUndefined();
    expect(push).toHaveBeenCalledWith({ body: { pageId: 'p1', kind: 'change' } });
  });
});

describe('the check (T-5.1, T-5.2, T-5.3, T-5.6, T-5.8)', () => {
  it('reads both versions, finds the functions in the matrix, and the AI writes a line and a check for each', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat)
      .mockResolvedValueOnce(
        change(
          [
            { table: 'Order', field: 'Total', item: 'Rule', before: 'Without tax', after: 'With tax', kind: 'Changed' },
            { table: 'Customer', field: 'Email', item: 'Required', before: 'No', after: 'Yes', kind: 'Changed' },
            { table: 'Order', field: 'Total', item: 'Bad kind', before: '', after: '', kind: 'Moved' }, // not Changed, Added or Removed: dropped
          ],
          [{ name: 'Place order', tickets: ['SHOP-1'], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }, { table: 'Order', field: 'Tax', letters: ['C'] }] }],
        ),
      )
      .mockResolvedValueOnce(
        tool('save_impact', {
          affected: [
            { id: 'p1/Place order', line: 'Its total changes.', check: 'Totals with tax.' },
            { id: 'p2/Send invoice', line: 'The invoice shows the new total.', check: 'Invoice amounts.' },
          ],
          maybe: [
            { id: 'p3/Add customer', howItRelates: 'Customers place orders.', line: 'Maybe the receipt.', check: 'The receipt.' },
            { id: 'nowhere/Made up', howItRelates: 'x', line: 'x', check: 'x' }, // not a learned function: dropped
          ],
        }),
      );
    await worker({ body: { pageId: 'p1', kind: 'change' } });

    const urls = vi.mocked(api.asUser().requestConfluence).mock.calls.map((c) => (c[0] as { value: string }).value);
    expect(urls.some((u) => u.includes('version=2'))).toBe(true);
    expect(urls.some((u) => u.includes('version=3'))).toBe(true);
    const first = JSON.stringify(vi.mocked(chat).mock.calls[0][0]);
    expect(first).toContain('Text of version 2');
    expect(first).toContain('Text of version 3');
    expect(first).not.toContain('Other total'); // another project never mixes in (US-25)
    expect(chat).toHaveBeenCalledTimes(2); // the doc's functions after the change come with the first answer (AC-5.6)

    const rec = await store.getPage('p1');
    const d = rec?.draft as Draft;
    expect(rec?.state).toBe('review');
    expect(d.page).toMatchObject({ fromVersion: 2, toVersion: 3 });
    expect(d.headline).toBe('Totals now include tax.');
    expect(d.change.details).toEqual([
      { table: 'Order', field: 'Total', item: 'Rule', before: 'Without tax', after: 'With tax', kind: 'Changed' },
      { table: 'Customer', field: 'Email', item: 'Required', before: 'No', after: 'Yes', kind: 'Changed' },
    ]);
    expect(d.fns).toEqual([fn('Place order', [{ entity: 'Order', field: 'Total', letters: ['C'] }, { entity: 'Order', field: 'Tax', letters: ['C'] }], [])]);
    // both changed fields are looked up: Order · Total and Customer · Email (AC-5.8); Send invoice keeps both its letters (AC-5.9)
    expect(d.affected).toEqual([
      { id: 'p3/Add customer', fn: 'Add customer', tickets: [], letters: ['C'], data: 'Email', line: '', check: '' },
      { id: 'p2/Send invoice', fn: 'Send invoice', tickets: ['SHOP-2'], letters: ['R', 'U'], data: 'Total', line: 'The invoice shows the new total.', check: 'Invoice amounts.' },
      { id: 'p1/Place order', fn: 'Place order', tickets: [], letters: ['C'], data: 'Total', line: 'Its total changes.', check: 'Totals with tax.' },
    ]);
    expect(d.maybe).toEqual([]); // Add customer is already sure, and the made-up one isn't learned
  });

  it('an edit that changes nothing in meaning has no functions affected, and makes only one AI call', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(change([]));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.draft).toMatchObject({ affected: [], maybe: [] });
    expect(chat).toHaveBeenCalledTimes(1);
  });

  // Code review, 9 Dec: a big doc's record must stay under Forge storage's size limit, and a save that fails must not hang.
  it('functions the edit left as they were are stored once, and still become the ready ones after the decision', async () => {
    await project();
    const same = fn('Place order', [{ entity: 'Order', field: 'Total', letters: ['C'] }]); // no tickets: the page links none
    await store.putPage({ ...(await store.getPage('p1'))!, fns: [same] });
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(change([], [{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }]));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.draft?.fns).toEqual([]);
    await call('closeDraft', { pageId: 'p1', outcome: 'closed' });
    expect((await store.getPage('p1'))?.fns).toEqual([same]);
  });

  it("a checked edit that can't be saved becomes Couldn't Check the Edit, not a silent wait", async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(change([]));
    const { kvs } = await import('@forge/kvs');
    const set = kvs.set.bind(kvs);
    const spy = vi.spyOn(kvs, 'set').mockImplementation((async (key: string, value: unknown) => {
      if ((value as { draft?: unknown })?.draft) throw new Error('Value too large');
      return set(key, value as never);
    }) as never);
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    spy.mockRestore();
    expect((await store.getPage('p1'))?.state).toBe('failed');
  });

  it('the AI writes its lists as text, at any depth: the check reads them the same (8 Dec bug)', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    const rows = JSON.stringify([{ table: 'Order', field: 'Total', letters: ['C'] }]);
    vi.mocked(chat)
      .mockResolvedValueOnce(
        tool('save_change', {
          headline: 'Totals now include tax.',
          changes: JSON.stringify([{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }]),
          functions: JSON.stringify([{ name: 'Place order', tickets: [], rows }]),
        }),
      )
      .mockResolvedValueOnce(
        tool('save_impact', {
          affected: JSON.stringify([{ id: 'p1/Place order', line: 'Its total changes.', check: 'Totals with tax.' }]),
          maybe: JSON.stringify([{ id: 'p3/Add customer', howItRelates: 'Customers place orders.', line: 'L', check: 'C' }]),
        }),
      );
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const d = (await store.getPage('p1'))?.draft as Draft;
    expect(d.fns).toEqual([fn('Place order', [{ entity: 'Order', field: 'Total', letters: ['C'] }], [])]);
    expect(d.affected.find((a) => a.id === 'p1/Place order')).toMatchObject({ line: 'Its total changes.', check: 'Totals with tax.' });
    expect(d.maybe.map((m) => m.id)).toEqual(['p3/Add customer']);
  });

  it('an AI list that is not a list at all counts as empty: the check is kept, never thrown away (the affected lines are there)', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat)
      .mockResolvedValueOnce(change([{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }, null as never]))
      .mockResolvedValueOnce(tool('save_impact', { affected: [{ id: 'p1/Place order', line: 'L', check: 'C' }, null], maybe: 'not a list', places: { what: 'no' } }));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const rec = await store.getPage('p1');
    expect(rec?.state).toBe('review');
    expect(chat).toHaveBeenCalledTimes(2); // usable as it is: no tidying
    expect(rec?.draft?.affected.find((a) => a.id === 'p1/Place order')).toMatchObject({ line: 'L', check: 'C' });
    expect(rec?.draft?.maybe).toEqual([]);
  });

  it('Maybe Affected holds the AI guesses from learned functions, each with how it relates', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat)
      .mockResolvedValueOnce(change([{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }]))
      .mockResolvedValueOnce(tool('save_impact', { affected: [{ id: 'p1/Place order', line: 'Its total changes.', check: 'Totals.' }], maybe: [{ id: 'p3/Add customer', howItRelates: 'Customers place orders.', line: 'L', check: 'C' }] }));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.draft?.maybe).toEqual([
      { id: 'p3/Add customer', fn: 'Add customer', tickets: [], letters: [], data: '', uses: 'Customers place orders.', line: 'L', check: 'C' },
    ]);
  });
});

describe('when the check fails or the budget is used up (T-5.4)', () => {
  it("the AI fails: Couldn't Check the Edit; Try Again runs the check again", async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockRejectedValue(new Error('model down'));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.state).toBe('failed');
    push.mockClear();
    expect(await call('retryCheck', { pageId: 'p1' })).toEqual({ ok: true });
    expect((await store.getPage('p1'))?.state).toBe('review');
    expect(push).toHaveBeenCalledWith({ body: { pageId: 'p1', kind: 'change' } });
  });

  it("a check that never ends: after 5.5 minutes (past the worker's 300 s) the app page shows it as Couldn't Check the Edit too", async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    const changes = async () => ((await call('getSpaceView', {})) as { changes: { pageId: string; state: string }[] }).changes;
    expect(await changes()).toMatchObject([{ pageId: 'p1', state: 'review' }]); // still checking
    await store.putPage({ ...(await store.getPage('p1'))!, checkAt: new Date(Date.now() - 6 * 60_000).toISOString() });
    expect(await changes()).toMatchObject([{ pageId: 'p1', state: 'failed' }]);
    expect((await store.getPage('p1'))?.state).toBe('failed');
  });

  it('the budget is used up before the check: AI Budget Used Up, the edit is kept, and it is checked when the app page opens with budget left', async () => {
    await project();
    confluence(3);
    vi.stubEnv('AI_CAP_USD', '3');
    await store.addSpend(3);
    await trigger({ page: { id: 'p1' } });
    expect(await store.getPage('p1')).toMatchObject({ state: 'held', edit: { fromVersion: 2, toVersion: 3 } });
    expect(push).not.toHaveBeenCalled();
    vi.stubEnv('AI_CAP_USD', '15');
    vi.mocked(api.asUser().requestConfluence).mockResolvedValueOnce(ok({ results: [{ id: 'p1', title: 'Orders', version: { number: 3, createdAt: '2026-12-08T10:00:00.000Z' } }] }));
    await call('listDocs', {});
    expect((await store.getPage('p1'))?.state).toBe('review');
    expect(push).toHaveBeenCalledWith({ body: { pageId: 'p1', kind: 'change' } });
    vi.unstubAllEnvs();
  });

  it('the budget runs out between the two calls: AI Budget Used Up, and nothing half-made is kept', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(
      tool('save_change', { headline: 'H', changes: [{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }], functions: [] }, { input_tokens: 1_000_000, output_tokens: 0 }),
    ); // $4: past the $3 cap
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const rec = await store.getPage('p1');
    expect(rec?.state).toBe('held');
    expect(rec?.draft).toBeUndefined();
    expect(chat).toHaveBeenCalledTimes(1);
  });
});

describe('a second edit before the BA decides (T-5.5)', () => {
  it('replaces the draft: one check from the ready version to the newest; an older check that ends late is dropped', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(change([]));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.draft).toBeDefined();

    confluence(4);
    await trigger({ page: { id: 'p1' } });
    const rec = await store.getPage('p1');
    expect(rec).toMatchObject({ state: 'review', edit: { fromVersion: 2, toVersion: 4 } });
    expect(rec?.draft).toBeUndefined();

    vi.mocked(chat).mockResolvedValueOnce(change([]));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.draft?.page.toVersion).toBe(4);
    expect(JSON.stringify(vi.mocked(chat).mock.calls.at(-1)![0])).toContain('Text of version 2');
  });

  it('keeps the tickets already posted, so a ticket is never posted twice', async () => {
    await project();
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(change([]));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const rec = (await store.getPage('p1'))!;
    await store.putPage({ ...rec, draft: { ...rec.draft!, posted: ['SHOP-2'] } }); // a post that reached only SHOP-2

    confluence(4);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(change([]));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await store.getPage('p1'))?.draft?.posted).toEqual(['SHOP-2']);
  });
});

describe('a decided change answers open questions and raises new ones (T-9.1, AC-9.1)', () => {
  it('the check finds them; they move only when the BA decides, naming the doc and its new version', async () => {
    await project();
    await store.putQuestion({ id: 'q1', spaceId: 's1', pageId: 'p2', doc: 'Invoices', text: 'Does the total include tax?', at: '2026-12-01T00:00:00.000Z' });
    await store.putQuestion({ id: 'q2', spaceId: 's1', pageId: 'p2', doc: 'Invoices', text: 'Who signs an invoice?', at: '2026-12-01T00:00:00.000Z' });
    await store.putAnswer('q2', { status: 'Not Needed', closedAt: '2026-12-02T00:00:00.000Z' });
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat)
      .mockResolvedValueOnce(tool('save_change', {
        headline: 'Totals now include tax.',
        changes: [{ table: 'Order', field: 'Total', item: 'Tax', before: 'Without tax', after: 'With tax', kind: 'Changed' }],
        functions: [{ name: 'Place order', tickets: ['SHOP-1'], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }],
        answered: [{ id: 'q1', answer: 'Yes, totals include tax.' }, { id: 'q2', answer: 'Closed already' }],
        questions: ['Which tax rate applies?', 'Who signs an invoice?'],
      }))
      .mockResolvedValueOnce(tool('save_impact', { affected: [{ id: 'p1/Place order', line: 'Its total changes.', check: 'Totals.' }], maybe: [] }));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const sent = JSON.stringify(vi.mocked(chat).mock.calls[0][0]);
    expect(sent).toContain('Does the total include tax?');
    expect(sent).not.toContain('"id":"q2"');
    const before = (await call('getSpaceView', {})) as { questions: { id: string; status: string }[] };
    expect(before.questions.find((q) => q.id === 'q1')?.status).toBe('New'); // nothing moves before the BA decides
    await call('closeDraft', { pageId: 'p1', outcome: 'closed' });
    const { questions } = (await call('getSpaceView', {})) as { questions: { id: string; text: string; status: string }[] };
    expect(questions.find((q) => q.id === 'q1')).toMatchObject({ status: 'Answered', answer: 'Yes, totals include tax.', by: { pageId: 'p1', title: 'Orders', version: 3 } });
    expect(questions.find((q) => q.id === 'q2')).toMatchObject({ status: 'Not Needed' });
    expect(questions.find((q) => q.text === 'Which tax rate applies?')).toMatchObject({ status: 'New', pageId: 'p1', doc: 'Orders' });
    expect(questions.filter((q) => q.text === 'Who signs an invoice?')).toHaveLength(1); // never asked twice
  });
});
