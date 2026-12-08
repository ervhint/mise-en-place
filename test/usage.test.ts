// U14: AI Usage, one row per AI job with what it cost. Each test makes up its own small project.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import { handler } from '../src/resolvers';
import { trigger } from '../src/events';
import { worker } from '../src/index';
import * as store from '../src/store';
import type { SpaceView } from '../src/types';

const call = (functionKey: string, payload: object, spaceId = 's1') =>
  handler({ call: { functionKey, payload }, context: { extension: { space: { id: spaceId } } } } as never, {} as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;

// Confluence: page p1 "Orders" in s1; each version's body says which version it is (the newest is `newest`).
const confluence = (newest = 3) =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann Editor' }] });
    const v = Number(u.match(/version=(\d+)/)?.[1] ?? newest);
    return ok({ title: 'Orders', spaceId: 's1', version: { number: v, createdAt: '2026-12-08T10:00:00.000Z', authorId: 'a1' }, body: { storage: { value: `<p>Text of version ${v}</p>` } } });
  });

// The AI's answer through its tool; 1M tokens in on Opus 5.5 = $4, 100k out = $2.
const tool = (name: string, args: object, usage = { input_tokens: 1_000_000, output_tokens: 100_000 }) =>
  ({ choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't', type: 'function', function: { name, arguments: args } }] } }], usage }) as never;
const reading = tool('save_functions', { functions: [{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }] });

beforeEach(() => vi.stubEnv('AI_CAP_USD', '1000')); // the made-up prices are big, so the cap never stops a call here
afterEach(() => vi.unstubAllEnvs());

const usage = async (spaceId = 's1') => ((await call('getSpaceView', {}, spaceId)) as SpaceView).usage;

describe('AI Usage: one row per AI job (T-14.1)', () => {
  it('a reading is one row, its gap questions another, each with what it cost, the model and the doc', async () => {
    confluence();
    vi.mocked(chat).mockResolvedValueOnce(reading).mockResolvedValueOnce(tool('save_gap_questions', { questions: [] }, { input_tokens: 100_000, output_tokens: 0 }));
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    const { rows } = await usage();
    expect(rows.map((r) => [r.what, r.pageId, r.title, r.model, r.usd]).sort()).toEqual([
      ['gaps', 'p1', 'Orders', 'Claude Opus 5.5', 0.4],
      ['read', 'p1', 'Orders', 'Claude Opus 5.5', 6],
    ]);
  });

  it('a change check is one row with both calls added up', async () => {
    await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Orders', state: 'ready', readyVersion: 2, fns: [{ fn: 'Place order', tickets: [], rows: [{ entity: 'Order', field: 'Total', letters: ['C'] }] }] });
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat)
      .mockResolvedValueOnce(tool('save_change', { headline: 'Totals include tax.', changes: [{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }], functions: [] }))
      .mockResolvedValueOnce(tool('save_impact', { affected: [{ id: 'p1/Place order', line: 'L', check: 'C' }] }, { input_tokens: 500_000, output_tokens: 0 }));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await usage()).rows.map((r) => [r.what, r.usd, r.failed])).toEqual([['check', 8, undefined]]);
  });

  it('a job that failed after it was paid for keeps its row, marked failed; a job that cost nothing has none', async () => {
    await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Orders', state: 'ready', readyVersion: 2, fns: [{ fn: 'Place order', tickets: [], rows: [{ entity: 'Order', field: 'Total', letters: ['C'] }] }] });
    confluence(3);
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat)
      .mockResolvedValueOnce(tool('save_change', { headline: 'x', changes: [{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }], functions: [] }))
      .mockRejectedValueOnce(new Error('model down'));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect((await usage()).rows.map((r) => [r.what, r.usd, r.failed])).toEqual([['check', 6, 'ai']]);
    vi.mocked(chat).mockRejectedValueOnce(new Error('model down')); // nothing paid: no row
    await call('readPage', { pageId: 'p2' });
    await worker({ body: { pageId: 'p2' } });
    expect((await usage()).rows).toHaveLength(1);
  });

  it('a reading that finds no function keeps its row, marked none', async () => {
    confluence();
    vi.mocked(chat).mockResolvedValueOnce(tool('save_functions', { functions: [] }));
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect((await usage()).rows.map((r) => [r.what, r.failed])).toEqual([['read', 'none']]);
  });

  it('a row that cannot be saved never stops the job (AC-14.5)', async () => {
    confluence();
    vi.mocked(chat).mockResolvedValueOnce(reading).mockResolvedValueOnce(tool('save_gap_questions', { questions: [] }));
    const spy = vi.spyOn(store, 'addUsage').mockRejectedValue(new Error('storage down'));
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'done' });
    spy.mockRestore();
  });
});

describe('AI Usage: this space only, and the totals add up (T-14.2)', () => {
  it('shows only this space, newest first; this month: this space, other spaces, and what was spent before the list', async () => {
    const month = store.thisMonth();
    const row = (at: string, spaceId: string, usd: number) => store.addUsage({ at, spaceId, pageId: 'p', title: 'T', what: 'read', model: 'M', usd });
    await row(`${month}-01T00:00:00.000Z`, 's1', 0.5);
    await row(`${month}-02T00:00:00.000Z`, 's1', 0.25);
    await row(`${month}-02T00:00:00.000Z`, 's2', 1);
    await row('2020-01-01T00:00:00.000Z', 's1', 9); // an old month: listed, not in this month's totals
    await store.addSpend(2); // this month on the site: 0.75 + 1 listed, 0.25 spent before the list started
    const u = await usage('s1');
    expect(u.rows.map((r) => r.usd)).toEqual([0.25, 0.5, 9]);
    expect(u).toMatchObject({ space: 0.75, other: 1, earlier: 0.25 });
    expect((await usage('s2')).rows.map((r) => r.usd)).toEqual([1]);
  });

  it('1,000 rows are one key each and all come back', async () => {
    for (let i = 0; i < 1000; i++) await store.addUsage({ at: new Date(2026, 11, 1, 0, 0, i).toISOString(), spaceId: 's1', pageId: 'p', title: 'T', what: 'check', model: 'M', usd: 0.01 });
    expect((await usage()).rows).toHaveLength(1000);
  });
});
