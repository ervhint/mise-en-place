// U6: the people on tickets, posting to Jira, and the matrix following the doc. Made-up shop docs (never the sample).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { peopleOn } from '../src/jira';
import { handler } from '../src/resolvers';
import * as store from '../src/store';
import type { Affected, Draft } from '../src/types';

const call = (functionKey: string, payload: object) => handler({ call: { functionKey, payload }, context: {} } as never, { principal: { accountId: 'me' } } as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;
const jira = vi.mocked(api.asUser().requestJira);
const comments = () => jira.mock.calls.filter((c) => (c[1] as { method?: string } | undefined)?.method === 'POST').map((c) => ({ url: (c[0] as { value: string }).value, body: JSON.parse((c[1] as { body: string }).body).body }));

const fn = (key: string, name: string): Affected => ({ id: `p2/${name}`, fn: name, tickets: [key], letters: ['R'], data: 'Total', line: `Line ${name}`, check: `Check ${name}` });
const newFns = [{ fn: 'Place order', tickets: ['SHOP-1'], rows: [{ entity: 'Order', field: 'Total', letters: ['C' as const, 'D' as const] }] }];
const draft: Draft = {
  page: { title: 'Place order', fromVersion: 1, toVersion: 2, editedBy: 'Ed', editedAt: '2026-12-10T10:00:00.000Z' },
  headline: 'Total can now be deleted.',
  change: { details: [{ table: 'Order', field: 'Total', item: 'Deletable', before: 'No', after: 'Yes', kind: 'Changed' }] },
  fns: newFns,
  affected: [fn('SHOP-2', 'Pay'), fn('SHOP-3', 'Ship')],
  maybe: [],
  people: [],
  reviewer: '',
};
const rec = (spaceId = 's1'): store.PageRecord => ({ pageId: 'p1', spaceId, title: 'Place order', state: 'review', fns: [{ fn: 'Place order', tickets: ['SHOP-1'], rows: [{ entity: 'Order', field: 'Total', letters: ['C'] }] }], draft, readyVersion: 1, readyBy: 'Old' });
const post = (extra: object = {}) =>
  call('postDraft', { pageId: 'p1', keys: ['SHOP-2', 'SHOP-3'], told: ['p2/Pay', 'p2/Ship'], mentions: [{ accountId: 'u1', name: 'Una', role: 'Assignee', tickets: ['SHOP-2'] }], all: ['SHOP-2', 'SHOP-3'], why: 'Found in testing', pageUrl: 'https://x/diff', ...extra });

beforeEach(() => {
  jira.mockResolvedValue(ok({}));
  vi.mocked(api.asUser().requestConfluence).mockResolvedValue(ok({ results: [{ publicName: 'Beth Decider' }] }));
});

describe('peopleOn (T-6.1)', () => {
  it('lists whoever is or was assigned and the watchers, each once, with all their tickets', async () => {
    jira.mockImplementation(async (url) => {
      const u = (url as { value: string }).value;
      if (u.includes('?fields=assignee')) return ok({ fields: { assignee: { accountId: 'u1', displayName: 'Una' } } });
      if (u.includes('/changelog')) return ok({ values: [{ items: [{ field: 'assignee', to: 'u2', toString: 'Vic' }, { field: 'status' }] }] });
      return ok({ watchers: [{ accountId: 'u2', displayName: 'Vic' }, { accountId: 'u3', displayName: 'Wen' }, { accountId: 'bot', displayName: 'Bot', accountType: 'app' }] });
    });
    expect(await peopleOn(['A-1', 'A-2'])).toEqual([
      { accountId: 'u1', name: 'Una', role: 'Assignee', tickets: ['A-1', 'A-2'] },
      { accountId: 'u2', name: 'Vic', role: 'Assignee', tickets: ['A-1', 'A-2'] }, // was assigned, now only watches: still told
      { accountId: 'u3', name: 'Wen', role: 'Watcher', tickets: ['A-1', 'A-2'] },
    ]);
  });
});

describe('postDraft', () => {
  it('posts one comment on each ticket with a real mention, then logs it and the doc becomes what the edit says (T-6.3, T-6.5, T-6.6)', async () => {
    await store.putPage(rec());
    expect(await post()).toEqual({ posted: ['SHOP-2', 'SHOP-3'], failed: [] });
    const sent = comments();
    expect(sent.map((c) => c.url)).toEqual(['/rest/api/3/issue/SHOP-2/comment', '/rest/api/3/issue/SHOP-3/comment']);
    expect(JSON.stringify(sent[0].body)).toContain('"type":"mention","attrs":{"id":"u1"');
    expect(JSON.stringify(sent[1].body)).not.toContain('mention'); // Una is only on SHOP-2
    expect(JSON.stringify(sent[0].body)).toContain('"text":"SHOP-3 Ship"');
    const after = await store.getPage('p1');
    expect(after).toMatchObject({ state: 'ready', readyVersion: 2, readyBy: 'Beth Decider', fns: newFns });
    expect(after?.draft).toBeUndefined();
    expect(await store.getChangeLog('s1')).toMatchObject([{ outcome: 'Posted', decidedBy: 'Beth Decider', tickets: ['SHOP-2', 'SHOP-3'], why: 'Found in testing', pageId: 'p1' }]);
  });

  it('tells only the functions left in the list (T-6.10)', async () => {
    await store.putPage(rec());
    await post({ keys: ['SHOP-3'], told: ['p2/Ship'], all: ['SHOP-3'] });
    expect(comments().map((c) => c.url)).toEqual(['/rest/api/3/issue/SHOP-3/comment']);
    expect(JSON.stringify(comments()[0].body)).not.toContain('Also affected');
  });

  it('keeps going after a failed ticket, and Try Again posts only the failed one, never twice (T-6.4)', async () => {
    await store.putPage(rec());
    jira.mockImplementation(async (url) => ((url as { value: string }).value.includes('SHOP-3') ? ({ ok: false, status: 500, json: async () => ({}) } as never) : ok({})));
    expect(await post()).toEqual({ posted: ['SHOP-2'], failed: ['SHOP-3'] });
    expect((await store.getPage('p1'))?.state).toBe('review'); // not decided yet
    expect(await store.getChangeLog('s1')).toEqual([]);

    jira.mockClear();
    jira.mockResolvedValue(ok({}));
    expect(await post({ keys: ['SHOP-2', 'SHOP-3'] })).toEqual({ posted: ['SHOP-3'], failed: [] }); // even if SHOP-2 is sent again
    expect(comments().map((c) => c.url)).toEqual(['/rest/api/3/issue/SHOP-3/comment']);
    expect((await store.getPage('p1'))?.state).toBe('ready');
  });
});

describe('postDraft and the questions waiting for the client (T-9.2, AC-9.2)', () => {
  it('each ticket gets the questions waiting for the client from its own function’s doc; New, Closed and other docs stay out', async () => {
    await store.putPage(rec());
    const q = (id: string, pageId: string, text: string) => store.putQuestion({ id, spaceId: 's1', pageId, doc: 'D', text, at: '2026-12-01T00:00:00.000Z' });
    await q('a', 'p2', 'Can a payment be split?');
    await q('b', 'p2', 'Still New, not told');
    await q('c', 'p2', 'Closed, not told');
    await q('d', 'p9', 'Another doc, not told');
    await q('e', 'p2', 'Known, not written yet, not told');
    await store.putAnswer('a', { status: 'Waiting', askedAt: '2026-12-02T00:00:00.000Z' });
    await store.putAnswer('c', { status: 'Not Needed', closedAt: '2026-12-02T00:00:00.000Z' });
    await store.putAnswer('d', { status: 'Waiting', askedAt: '2026-12-02T00:00:00.000Z' });
    await store.putAnswer('e', { status: 'To Write', askedAt: '2026-12-02T00:00:00.000Z' });
    await post();
    const sent = JSON.stringify(comments()[0].body);
    expect(sent).toContain('Can a payment be split?');
    expect(sent).not.toContain('not told');
  });
});

describe('postDraft with many tickets (T-6.4)', () => {
  it('saves each batch of five, and past the time limit leaves the rest for Try Again, nothing twice', async () => {
    const many = Array.from({ length: 12 }, (_, i) => fn(`SHOP-${i + 10}`, `Fn ${i}`));
    const r = rec();
    r.draft = { ...draft, affected: many };
    await store.putPage(r);
    const keys = many.flatMap((a) => a.tickets);
    const real = Date.now();
    let calls = 0;
    // after the first batch the clock jumps past the limit
    vi.spyOn(Date, 'now').mockImplementation(() => (calls++ < 2 ? real : real + 60_000));
    const res = (await post({ keys, told: many.map((a) => a.id), all: keys })) as { posted: string[]; failed: string[] };
    vi.restoreAllMocks();
    expect(res.posted).toEqual(keys.slice(0, 5));
    expect(res.failed).toEqual(keys.slice(5));
    expect((await store.getPage('p1'))?.draft?.posted).toEqual(keys.slice(0, 5)); // saved, so a lost answer loses nothing
    jira.mockClear();
    jira.mockResolvedValue(ok({}));
    const again = (await post({ keys, told: many.map((a) => a.id), all: keys })) as { posted: string[]; failed: string[] };
    expect(again.posted).toEqual(keys.slice(5));
    expect(comments().length).toBe(7); // only the 7 left
  });
});

describe('closeDraft', () => {
  it('Tell Nobody logs the decision and the matrix still takes in the edit; Decide Later changes nothing (T-6.6, T-6.7)', async () => {
    await store.putPage(rec());
    await call('closeDraft', { pageId: 'p1', outcome: 'waiting' });
    expect((await store.getPage('p1'))?.state).toBe('review');
    await call('closeDraft', { pageId: 'p1', outcome: 'closed' });
    expect(await store.getPage('p1')).toMatchObject({ state: 'ready', readyVersion: 2, fns: newFns });
    expect(await store.getChangeLog('s1')).toMatchObject([{ outcome: 'Nobody Told', tickets: [] }]);
    expect(comments()).toEqual([]);
  });
});

describe('the Change Log (T-6.8)', () => {
  it('keeps one key per row and shows only this space', async () => {
    const e = { title: 'T', fromVersion: 1, toVersion: 2, headline: 'h', why: '', decidedBy: 'x', tickets: [], outcome: 'Posted' as const };
    await store.addChange({ ...e, at: '2026-12-01T00:00:00.000Z', spaceId: 's1', pageId: 'p1' });
    await store.addChange({ ...e, at: '2026-12-02T00:00:00.000Z', spaceId: 's1', pageId: 'p1' });
    await store.addChange({ ...e, at: '2026-12-03T00:00:00.000Z', spaceId: 's2', pageId: 'p9' });
    expect((await store.getChangeLog('s1')).map((c) => c.at)).toEqual(['2026-12-02T00:00:00.000Z', '2026-12-01T00:00:00.000Z']);
    expect(await store.getChangeLog('s2')).toHaveLength(1);
  });

  it('holds 1,000 rows across two spaces, each space seeing only its own, newest first', async () => {
    const e = { title: 'T', fromVersion: 1, toVersion: 2, headline: 'h', why: '', decidedBy: 'x', tickets: [], outcome: 'Nobody Told' as const, pageId: 'p1' };
    for (let i = 0; i < 1000; i++) await store.addChange({ ...e, at: new Date(Date.UTC(2026, 11, 1, 0, 0, i)).toISOString(), spaceId: i % 2 ? 's1' : 's2' });
    const mine = await store.getChangeLog('s1');
    expect(mine).toHaveLength(500);
    expect(mine[0].at > mine[499].at).toBe(true);
    expect((await store.getChangeLog('s2')).every((c) => c.spaceId === 's2')).toBe(true);
  });
});

describe('what writes to Jira (T-6.9)', () => {
  it('no other screen call writes to Jira; only Post does', async () => {
    await store.putPage(rec());
    const space = { extension: { space: { id: 's1' } } };
    const as = (functionKey: string, payload: object = { pageId: 'p1' }) => handler({ call: { functionKey, payload }, context: space } as never, { principal: { accountId: 'me' } } as never);
    vi.mocked(api.asUser().requestConfluence).mockResolvedValue(ok({ results: [], title: 'Place order', spaceId: 's1' }));
    for (const key of ['getPageView', 'getSpaceView', 'listDocs', 'readCost', 'getJob', 'retryCheck', 'setNotReq', 'answerQuestion']) await as(key, { pageId: 'p1', on: true, id: 'q', action: 'Not Needed' }).catch(() => {});
    await as('closeDraft', { pageId: 'p1', outcome: 'waiting' });
    await as('closeDraft', { pageId: 'p1', outcome: 'closed' });
    expect(jira.mock.calls.filter((c) => (c[1] as { method?: string } | undefined)?.method)).toEqual([]);
    await post();
    expect(comments().length).toBe(0); // the draft was already decided above, so a late Post has nothing to send
  });
});
