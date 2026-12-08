// 8 Dec: an AI answer the app can't read. Step 1 the prompt asks for lists as lists; step 2 the free cleaner (`args`);
// step 3 Sonnet tidies it (moves the content into the form, adds nothing); step 4 stop safely and log the raw answer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import { handler } from '../src/resolvers';
import { trigger } from '../src/events';
import { worker } from '../src/index';
import { buildComment } from '../src/comment';
import * as store from '../src/store';
import type { Draft, SpaceView } from '../src/types';

const call = (functionKey: string, payload: object) =>
  handler({ call: { functionKey, payload }, context: { extension: { space: { id: 's1' } } } } as never, {} as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;
const confluence = (newest = 3) =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann Editor' }] });
    const v = Number(u.match(/version=(\d+)/)?.[1] ?? newest);
    return ok({ title: 'Orders', spaceId: 's1', version: { number: v, createdAt: '2026-12-08T10:00:00.000Z', authorId: 'a1' }, body: { storage: { value: `<p>Text of version ${v}</p>` } } });
  });
const tool = (name: string, args: unknown, usage = { input_tokens: 1000, output_tokens: 100 }) =>
  ({ choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't', type: 'function', function: { name, arguments: args } }] } }], usage }) as never;
const fn = { fn: 'Place order', tickets: ['SHOP-1'], rows: [{ entity: 'Order', field: 'Total', letters: ['C' as const] }] };
const change = tool('save_change', { headline: 'Totals include tax.', changes: [{ table: 'Order', field: 'Total', item: 'Rule', before: 'a', after: 'b', kind: 'Changed' }], functions: [] });
const lines = { affected: [{ id: 'p1/Place order', line: 'Its total changes.', check: 'Totals with tax.' }], maybe: [] };

async function edited() {
  await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Orders', state: 'ready', readyVersion: 2, fns: [fn] });
  confluence(3);
  await trigger({ page: { id: 'p1' } });
}
const model = (n: number) => vi.mocked(chat).mock.calls[n][0].model;
const sent = (n: number) => JSON.stringify(vi.mocked(chat).mock.calls[n][0].messages);

beforeEach(() => vi.stubEnv('AI_CAP_USD', '15'));
afterEach(() => vi.unstubAllEnvs());

describe('step 1: every prompt asks for lists as lists', () => {
  it('the reading, the gap questions and both change calls say it', async () => {
    confluence();
    vi.mocked(chat).mockResolvedValueOnce(tool('save_functions', { functions: [{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }] })).mockResolvedValueOnce(tool('save_gap_questions', { questions: [] }));
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    await edited();
    vi.mocked(chat).mockResolvedValueOnce(change).mockResolvedValueOnce(tool('save_impact', lines));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect(chat).toHaveBeenCalledTimes(4);
    for (let n = 0; n < 4; n++) expect(sent(n)).toContain('Fill each list as a list, never as text.');
  });
});

describe('step 3: Sonnet tidies an answer the code still cannot read', () => {
  it('a change check: Sonnet gets only the messy answer and the form, its tidy answer is used, and AI Usage says so', async () => {
    await edited();
    vi.mocked(chat)
      .mockResolvedValueOnce(change)
      .mockResolvedValueOnce(tool('save_impact', { affected: { 'p1/Place order': { line: 'Its total changes.', check: 'Totals with tax.' } } })) // a shape the cleaner doesn't know
      .mockResolvedValueOnce(tool('save_impact', lines));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect(model(1)).toBe('claude-opus-5-5');
    expect(model(2)).toBe('claude-sonnet-5-5');
    expect(sent(2)).toContain('Its total changes.'); // the messy answer
    expect(sent(2)).not.toContain('Text of version'); // no docs
    expect(vi.mocked(chat).mock.calls[2][0].tool_choice).toEqual({ type: 'function', function: { name: 'save_impact' } });
    const rec = await store.getPage('p1');
    expect(rec?.state).toBe('review');
    expect((rec?.draft as Draft).affected[0]).toMatchObject({ line: 'Its total changes.', check: 'Totals with tax.' });
    const { rows } = ((await call('getSpaceView', {})) as SpaceView).usage;
    expect(rows).toMatchObject([{ what: 'check', tidiedBy: 'Claude Sonnet 5.5' }]);
  });

  it('a reading with no form at all (plain text): Sonnet puts it in the form', async () => {
    confluence();
    vi.mocked(chat)
      .mockResolvedValueOnce({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Function Place order creates Order Total.' } }], usage: { input_tokens: 10, output_tokens: 10 } } as never)
      .mockResolvedValueOnce(tool('save_functions', { functions: [{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C'] }] }] }))
      .mockResolvedValueOnce(tool('save_gap_questions', { questions: [] }));
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(model(1)).toBe('claude-sonnet-5-5');
    expect(sent(1)).toContain('Function Place order creates Order Total.');
    expect(await call('getJob', { pageId: 'p1' })).toMatchObject({ status: 'done', fns: [{ fn: 'Place order' }] });
  });

  it('a tidy answer needs no Sonnet: one call each, no tidying', async () => {
    await edited();
    vi.mocked(chat).mockResolvedValueOnce(change).mockResolvedValueOnce(tool('save_impact', lines));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    expect(chat).toHaveBeenCalledTimes(2);
    const { rows } = ((await call('getSpaceView', {})) as SpaceView).usage;
    expect(rows[0].tidiedBy).toBeUndefined();
  });
});

describe('step 4: when even Sonnet cannot fix it, stop safely', () => {
  it("Couldn't Check the Edit (nothing to post), the raw answer in the log, the job's row marked failed", async () => {
    await edited();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(chat)
      .mockResolvedValueOnce(change)
      .mockResolvedValueOnce(tool('save_impact', { affected: 'no idea' }))
      .mockResolvedValueOnce(tool('save_impact', { affected: [{ id: 'p1/Place order', line: '', check: '' }] })); // still no line
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const rec = await store.getPage('p1');
    expect(rec?.state).toBe('failed');
    expect(rec?.draft).toBeUndefined();
    expect(log.mock.calls.some((c) => String(c[0]).includes("The AI's answer could not be read") && String(c.slice(1)).includes('no idea'))).toBe(true);
    const { rows } = ((await call('getSpaceView', {})) as SpaceView).usage;
    expect(rows).toMatchObject([{ what: 'check', failed: 'ai', tidiedBy: 'Claude Sonnet 5.5' }]);
    log.mockRestore();
  });
});

describe('the Jira comment never has an empty line', () => {
  it('no "For this ticket" or "What to check" without text, and no empty text anywhere', () => {
    const draft = { page: { title: 'Orders', fromVersion: 1, toVersion: 2, editedBy: 'Ann', editedAt: '' }, headline: '', change: { details: [] }, fns: [], affected: [], maybe: [], people: [], reviewer: '' } as unknown as Draft;
    const a = { id: 'p1/Place order', fn: 'Place order', tickets: ['SHOP-1'], letters: ['C' as const], data: 'Total', line: '', check: '' };
    const body = JSON.stringify(buildComment({ draft, a, others: [], why: '', mentions: [], pageUrl: 'https://x' }));
    expect(body).not.toContain('For this ticket');
    expect(body).not.toContain('What to check');
    expect(body).not.toContain('"text":""');
  });
});
