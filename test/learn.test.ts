// U3: learning a doc with the AI. Each test makes up its own small project (never the prepared sample docs).
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import * as events from '@forge/events';
import { handler } from '../src/resolvers';
import { worker } from '../src/learnDoc';
import { ticketsIn } from '../src/confluence';
import * as store from '../src/store';
import type { Learned } from '../src/types';

const push = (events as unknown as { push: ReturnType<typeof vi.fn> }).push;
const ctx = { extension: { space: { id: 's1' } } };
const call = (functionKey: string, payload: object) => handler({ call: { functionKey, payload }, context: ctx } as never, { principal: { accountId: 'acc-1' } } as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;

// Confluence: every page is "Page <id>" in space s1, version 4, with this body; one person, "Bea Analyst".
const confluence = (body = '<p>A doc</p>') =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Bea Analyst' }] });
    const id = u.split('/pages/')[1].split('?')[0];
    return ok({ title: `Page ${id}`, spaceId: 's1', version: { number: 4, createdAt: '2026-12-05T10:00:00.000Z' }, body: { storage: { value: body } } });
  });

// What the AI answers: the functions it found, through the save_functions tool, and the tokens it used.
const aiFinds = (functions: unknown[], usage = { input_tokens: 1_000_000, output_tokens: 100_000 }) =>
  vi.mocked(chat).mockResolvedValue({
    choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't1', type: 'function', function: { name: 'save_functions', arguments: { functions } } }] } }],
    usage,
  } as never);

const month = new Date().toISOString().slice(0, 7);

describe('tickets on a page (T-3.3)', () => {
  it('finds tickets from a Jira macro and from /browse/ links, once each', () => {
    const body =
      '<ac:structured-macro ac:name="jira"><ac:parameter ac:name="key">SHOP-12</ac:parameter></ac:structured-macro>' +
      '<a href="https://x.atlassian.net/browse/SHOP-7">SHOP-7</a><a href="https://x.atlassian.net/browse/SHOP-12">again</a>';
    expect(ticketsIn(body)).toEqual(['SHOP-12', 'SHOP-7']);
  });
  it('finds none on a page without tickets', () => {
    expect(ticketsIn('<p>No links here</p>')).toEqual([]);
  });
});

describe('Mark as Ready → Yes, Read It', () => {
  it('puts a learn job on the queue and returns at once (Forge 25 s limit)', async () => {
    confluence();
    expect(await call('readPage', { pageId: 'p1' })).toEqual({ waiting: true });
    expect(push).toHaveBeenCalledWith({ body: { pageId: 'p1' } });
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'waiting' });
  });

  it('the AI finds several functions, each with its tables, fields, letters and its own tickets (AC-3.1, AC-3.3)', async () => {
    confluence('<p>Orders</p><a href="https://x/browse/SHOP-1">SHOP-1</a><a href="https://x/browse/SHOP-2">SHOP-2</a>');
    aiFinds([
      { name: 'Place order', purpose: 'The customer orders.', tickets: ['SHOP-1'], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] },
      { name: 'Cancel order', purpose: 'The customer cancels.', tickets: ['SHOP-2', 'NOT-ON-PAGE-9'], rows: [{ table: 'Order', field: 'Status', letters: ['U', 'X'] }] },
    ]);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    const job = (await call('getJob', { pageId: 'p1' })) as { status: string; fns: Learned[] };
    expect(job.status).toBe('done');
    expect(job.fns).toEqual([
      { fn: 'Place order', purpose: 'The customer orders.', tickets: ['SHOP-1'], rows: [{ entity: 'Order', field: 'Total', letters: ['C'] }] },
      // a ticket the page doesn't link, and a letter that isn't C, R, U or D, are dropped
      { fn: 'Cancel order', purpose: 'The customer cancels.', tickets: ['SHOP-2'], rows: [{ entity: 'Order', field: 'Status', letters: ['U'] }] },
    ]);
    expect((await store.getPage('p1'))?.state).toBe('writing'); // nothing is saved before the BA checks it
  });

  it('gives the AI the page text and what this space already knows, so it can link another name for a field (AC-3.2)', async () => {
    await store.putPage({ pageId: 'p0', spaceId: 's1', title: 'Add customer', state: 'ready', fns: [{ fn: 'Add customer', tickets: [], rows: [{ entity: 'Customer', field: 'Email', letters: ['C'] }] }] });
    await store.putPage({ pageId: 'x0', spaceId: 'other', title: 'Elsewhere', state: 'ready', fns: [{ fn: 'Secret thing', tickets: [], rows: [{ entity: 'Vault', field: 'Code', letters: ['R'] }] }] });
    confluence('<p>Send to the contact address</p>');
    aiFinds([{ name: 'Send newsletter', tickets: [], rows: [{ table: 'Customer', field: 'Email', letters: ['R'], otherName: 'contact address' }] }]);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    const prompt = JSON.stringify(vi.mocked(chat).mock.calls[0][0]);
    expect(prompt).toContain('Send to the contact address');
    expect(prompt).toContain('Email');
    expect(prompt).not.toContain('Secret thing'); // another project never mixes in (US-25)
    const job = (await call('getJob', { pageId: 'p1' })) as { fns: Learned[] };
    expect(job.fns[0].rows[0]).toEqual({ entity: 'Customer', field: 'Email', letters: ['R'], alias: 'contact address' });
  });

  it('keeps table-level rows when the doc names no fields (T-3.8)', async () => {
    confluence();
    aiFinds([{ name: 'Archive', tickets: [], rows: [{ table: 'Invoice', field: '', letters: ['D'] }] }]);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(((await call('getJob', { pageId: 'p1' })) as { fns: Learned[] }).fns[0].rows).toEqual([{ entity: 'Invoice', field: '', letters: ['D'] }]);
  });
});

describe('one row per field', () => {
  it('joins the letters when the AI names the same field twice in a function', async () => {
    confluence();
    aiFinds([{ name: 'Book', tickets: [], rows: [{ table: 'Slot', field: 'Time', letters: ['C'] }, { table: 'Slot', field: 'Time', letters: ['R'] }] }]);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(((await call('getJob', { pageId: 'p1' })) as { fns: Learned[] }).fns[0].rows).toEqual([{ entity: 'Slot', field: 'Time', letters: ['C', 'R'] }]);
  });
});

describe('the AI writes its lists as text (8 Dec bug)', () => {
  it('functions, rows and letters written as text are read the same; a row that is not an object is dropped', async () => {
    confluence();
    aiFinds(JSON.stringify([{ name: 'Place order', purpose: 'Orders.', tickets: '[]', rows: JSON.stringify([{ table: 'Order', field: 'Total', letters: '["C","R"]' }, null, 'junk']) }]) as never);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'done', fns: [{ fn: 'Place order', rows: [{ entity: 'Order', field: 'Total', letters: ['C', 'R'] }] }] });
  });
});

describe('when the AI finds nothing or fails (T-3.5)', () => {
  it('finds nothing: the job says none, and the doc stays in Writing', async () => {
    confluence();
    aiFinds([]);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'failed', error: 'none' });
    expect((await store.getPage('p1'))?.state).toBe('writing');
  });

  it('fails: the job says ai, and the doc stays in Writing', async () => {
    confluence();
    vi.mocked(chat).mockRejectedValue(new Error('model down'));
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'failed', error: 'ai' });
    expect((await store.getPage('p1'))?.state).toBe('writing');
  });

  it("takes too long: a job waiting over 5.5 minutes (past the worker's 300 s) counts as failed", async () => {
    confluence();
    await call('readPage', { pageId: 'p1' });
    await store.putJob('p1', { status: 'waiting', at: new Date(Date.now() - 6 * 60_000).toISOString() });
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'failed', error: 'ai' });
  });
});

describe('the AI budget (T-3.6, T-3.7)', () => {
  it("adds each call's real cost to this month's spend, and the app page shows it", async () => {
    confluence();
    aiFinds([{ name: 'Anything', tickets: [], rows: [{ table: 'T', field: 'F', letters: ['R'] }] }], { input_tokens: 1_000_000, output_tokens: 100_000 });
    await store.addSpend(1);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    // Opus 5.5 on Forge LLM: $4 per million tokens in, $20 per million out → $4 + $2
    expect(await store.getSpend(month)).toBeCloseTo(7);
    vi.stubEnv('AI_CAP_USD', '15');
    expect(((await call('getSpaceView', {})) as { budget: object }).budget).toEqual({ used: 7, cap: 15 });
    vi.unstubAllEnvs();
  });

  it('when the spend has reached the cap, Mark as Ready says the budget is used up and makes no AI call', async () => {
    confluence();
    vi.stubEnv('AI_CAP_USD', '3');
    await store.addSpend(3);
    expect(await call('readPage', { pageId: 'p1' })).toEqual({ error: 'budget' });
    expect(push).not.toHaveBeenCalled();
    await worker({ body: { pageId: 'p1' } }); // a job already on the queue doesn't call the AI either
    expect(chat).not.toHaveBeenCalled();
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'failed', error: 'budget' });
    vi.unstubAllEnvs();
  });
});

describe('Save What Was Learned (AC-3.4)', () => {
  it('saves exactly what the BA kept, with the version that was read, the real name and the date', async () => {
    confluence();
    aiFinds([{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }, { table: 'Order', field: 'Note', letters: ['C'] }] }]);
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    const kept: Learned[] = [{ fn: 'Place order', tickets: [], rows: [{ entity: 'Order', field: 'Total', letters: ['C', 'R'] }] }];
    await call('saveLearned', { pageId: 'p1', fns: kept });
    const rec = await store.getPage('p1');
    expect(rec).toMatchObject({ state: 'ready', fns: kept, readyVersion: 4, readyBy: 'Bea Analyst' });
    expect(rec?.readyAt).toMatch(/^\d{4}-\d\d-\d\dT/);
    expect(await store.getJob('p1')).toBeUndefined();
  });
});

describe('Mark as Ready when the budget is used up (AC-3.7)', () => {
  it('the page view says so before Yes, Read It', async () => {
    confluence();
    vi.stubEnv('AI_CAP_USD', '3');
    expect(await call('getPageView', { pageId: 'p1' })).toMatchObject({ budgetUsed: false });
    await store.addSpend(3);
    expect(await call('getPageView', { pageId: 'p1' })).toMatchObject({ budgetUsed: true });
    vi.unstubAllEnvs();
  });
});

describe('Is This Doc Ready?: the model and about what the reading costs', () => {
  it('names the model, a price that grows with the doc, and this month\'s budget, without calling the AI', async () => {
    confluence('<p>Short</p>');
    const short = (await call('readCost', { pageId: 'p1' })) as { model: string; cost: number; used: number; cap: number };
    confluence(`<p>${'Long doc. '.repeat(2000)}</p>`);
    const long = (await call('readCost', { pageId: 'p1' })) as { cost: number };
    expect(short).toMatchObject({ model: 'Claude Opus 5.5', used: 0, cap: 3 });
    expect(short.cost).toBeGreaterThan(0);
    expect(long.cost).toBeGreaterThan(short.cost);
    expect(chat).not.toHaveBeenCalled();
  });
});
