import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { handler } from '../src/resolvers';
import * as store from '../src/store';
import { waitingChanges } from '../src/changes';
import type { PageRecord } from '../src/store';

const edit = (n: number, at: string) => ({ title: `Doc ${n}`, fromVersion: 1, toVersion: 2, editedBy: 'x', editedAt: at });
const aff = (id: string) => ({ id, fn: 'f', tickets: [], letters: [], data: '', line: '', check: '' });
const rec = (id: string, p: Partial<PageRecord>): PageRecord => ({ pageId: id, title: `Doc ${id}`, state: 'ready', ...p });
const done = (id: string, ids: string[], at = '2026-12-01T00:00:00Z'): PageRecord =>
  rec(id, { state: 'review', draft: { page: edit(1, at), headline: 'h', change: { details: [] }, fns: [], affected: ids.map(aff), maybe: [], people: [], reviewer: '' } });

describe('waitingChanges (T-13.6)', () => {
  it('0 waiting', () => expect(waitingChanges([rec('a', {}), rec('b', { state: 'writing' })])).toEqual([]));
  it('1 waiting, counting distinct other docs', () => {
    const [c] = waitingChanges([done('a', ['a/x', 'b/y', 'b/z', 'c/w'])]);
    expect(c).toMatchObject({ functionCount: 4, otherDocCount: 2, headline: 'h' });
  });
  it('25 waiting; a running check, a held and a failed one have no counts; newest first', () => {
    const many = Array.from({ length: 22 }, (_, i) => done(`p${i}`, [], `2026-12-01T00:${String(i).padStart(2, '0')}:00Z`));
    const running = rec('r', { state: 'review', edit: edit(2, '2026-12-05T00:00:00Z') });
    const held = rec('h', { state: 'held', edit: edit(3, '2026-12-02T00:00:00Z') });
    const failed = rec('f', { state: 'failed', edit: edit(4, '2026-12-03T00:00:00Z') });
    const all = waitingChanges([...many, running, held, failed]);
    expect(all).toHaveLength(25);
    expect(all[0].pageId).toBe('r');
    expect(all[0].functionCount).toBeUndefined();
  });
});

const call = (functionKey: string, payload: object = {}) =>
  handler({ call: { functionKey, payload }, context: { extension: { space: { id: 's1' } } } } as never, { principal: { accountId: 'me' } } as never);

describe('the screens get the new fields (T-13.5, T-13.6)', () => {
  it('getSpaceView lists only the waiting docs of its own space; getPageView names the docs the functions come from', async () => {
    vi.mocked(api.asUser().requestJira).mockResolvedValue({ ok: true, status: 200, json: async () => ({}) } as never);
    vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => ({ ok: true, status: 200, json: async () => ((url as { value: string }).value === '/wiki/api/v2/pages/a' ? { title: 'Order doc', spaceId: 's1' } : { results: [] }) }) as never);
    await store.putPage({ ...done('a', ['a/x', 'b/y']), spaceId: 's1', title: 'Order doc', fns: [{ fn: 'x', tickets: [], rows: [] }] });
    await store.putPage({ ...done('z', ['z/x']), spaceId: 's2' });
    await store.putPage(rec('b', { spaceId: 's1', title: 'Stock doc', fns: [{ fn: 'y', tickets: [], rows: [] }] }));

    const view = (await call('getSpaceView')) as { changes: { pageId: string; functionCount: number; otherDocCount: number }[] };
    expect(view.changes).toEqual([expect.objectContaining({ pageId: 'a', functionCount: 2, otherDocCount: 1 })]);

    const page = (await call('getPageView', { pageId: 'a' })) as { draft: { docTitles: Record<string, string> } };
    expect(page.draft.docTitles).toEqual({ a: 'Order doc', b: 'Stock doc' });
  });
});
