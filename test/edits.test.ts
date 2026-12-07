// U1: a real edit to a ready doc becomes one change to review. Each test makes up its own small project.
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import * as events from '@forge/events';
import { handler } from '../src/resolvers';
import { trigger } from '../src/events';
import * as store from '../src/store';

const call = (functionKey: string, payload: object, spaceId: string) =>
  handler({ call: { functionKey, payload }, context: { extension: { space: { id: spaceId } } } } as never, {} as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;

// What Confluence says each page's newest version is, and who wrote it.
const confluence = (newest: Record<string, number>) =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann Editor' }] });
    const id = u.split('/pages/')[1];
    return ok({ title: `Page ${id}`, spaceId: 's1', version: { number: newest[id], createdAt: '2026-12-03T10:00:00.000Z', authorId: 'a1' } });
  });
const asRecord = (pageId: string, over: Partial<store.PageRecord> = {}): store.PageRecord => ({
  pageId, spaceId: 's1', title: `Page ${pageId}`, state: 'ready', readyVersion: 2, ...over,
});

describe('noticing edits', () => {
  it('a ready page that was edited gets a draft with the real versions, editor and time', async () => {
    await store.putPage(asRecord('p1'));
    confluence({ p1: 3 });
    await trigger({ page: { id: 'p1' } });
    const rec = await store.getPage('p1');
    expect(rec?.state).toBe('review');
    expect(rec?.edit).toEqual({ title: 'Page p1', fromVersion: 2, toVersion: 3, editedBy: 'Ann Editor', editedAt: '2026-12-03T10:00:00.000Z' });
  });

  it('a second edit before the decision moves the same draft on (US-16)', async () => {
    await store.putPage(asRecord('p1', { readyVersion: 3 }));
    confluence({ p1: 4 });
    await trigger({ page: { id: 'p1' } });
    confluence({ p1: 5 });
    await trigger({ page: { id: 'p1' } });
    expect((await store.getPage('p1'))?.edit).toMatchObject({ fromVersion: 3, toVersion: 5 });
  });

  it('leaves a Writing page and a Not Requirement Specs page alone', async () => {
    await store.putPage(asRecord('w', { state: 'writing', readyVersion: undefined }));
    await store.putPage(asRecord('n'));
    await store.setNotReq(['n']);
    confluence({ w: 5, n: 5 });
    await trigger({ page: { id: 'w' } });
    await trigger({ page: { id: 'n' } });
    expect((await store.getPage('w'))?.state).toBe('writing');
    expect((await store.getPage('n'))?.edit).toBeUndefined();
  });

  it('Docs in This Space finds a newer version whose event never came', async () => {
    await store.putPage(asRecord('p1'));
    vi.mocked(api.asUser().requestConfluence)
      .mockResolvedValueOnce(ok({ results: [{ id: 'p1', title: 'Page p1', version: { number: 4, createdAt: '2026-12-03T10:00:00.000Z', authorId: 'a1' } }] }))
      .mockResolvedValue(ok({ results: [{ publicName: 'Ann Editor' }] }));
    expect(await call('listDocs', {}, 's1')).toEqual([{ pageId: 'p1', title: 'Page p1', state: 'review', notReq: false }]);
    expect((await store.getPage('p1'))?.edit?.toVersion).toBe(4);
  });

  it('lists every page when Confluence answers in several pieces', async () => {
    const piece = (from: number, n: number, next?: string) =>
      ok({ results: Array.from({ length: n }, (_, i) => ({ id: String(from + i), title: `T${from + i}` })), _links: next ? { next } : {} });
    vi.mocked(api.asUser().requestConfluence)
      .mockResolvedValueOnce(piece(0, 250, '/wiki/api/v2/spaces/s1/pages?cursor=a'))
      .mockResolvedValueOnce(piece(250, 250, '/wiki/api/v2/spaces/s1/pages?cursor=b'))
      .mockResolvedValueOnce(piece(500, 10));
    expect(await call('listDocs', {}, 's1')).toHaveLength(510);
  });

  it('shows only the learned docs of the space it is opened in (US-25)', async () => {
    await store.putPage(asRecord('a', { spaceId: 's1' }));
    await store.putPage(asRecord('b', { spaceId: 's2' }));
    const view = (await call('getSpaceView', {}, 's1')) as { functions: { pageId: string }[] };
    expect(view.functions.map((f) => f.pageId)).toEqual(['a']);
  });
});

describe('an edit that only adds or removes Jira links: no AI check (links-only)', () => {
  const push = (events as unknown as { push: ReturnType<typeof vi.fn> }).push;
  const link = (key: string) => `<a href="https://x.atlassian.net/browse/${key}" data-card-appearance="inline">https://x.atlassian.net/browse/${key}</a>`;
  const macro = (key: string) => `<ac:structured-macro ac:name="jira" ac:schema-version="1"><ac:parameter ac:name="key">${key}</ac:parameter></ac:structured-macro>`;
  // Page p1: each version's body; Jira: each ticket's title.
  const site = (bodies: Record<number, string>, titles: Record<string, string> = {}) => {
    const newest = Math.max(...Object.keys(bodies).map(Number));
    vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
      const u = (url as { value: string }).value;
      if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann Editor' }] });
      const v = Number(u.match(/version=(\d+)/)?.[1] ?? newest);
      return ok({ title: 'Page p1', spaceId: 's1', version: { number: v, createdAt: '2026-12-03T10:00:00.000Z', authorId: 'a1' }, body: { storage: { value: bodies[v] } } });
    });
    vi.mocked(api.asUser().requestJira).mockImplementation(async () =>
      ok({ issues: Object.entries(titles).map(([key, summary]) => ({ key, fields: { summary } })) }));
  };
  const fn = (name: string, tickets: string[] = []) => ({ fn: name, tickets, rows: [{ entity: 'Order', field: 'Total', letters: ['C' as const] }] });

  it('a doc with one function: the new ticket is its, the doc stays ready at the new version, nothing is queued', async () => {
    await store.putPage(asRecord('p1', { fns: [fn('Place order')] }));
    site({ 2: '<p>Orders have a total.</p>', 3: `<p>Orders have a total.</p><p>${link('SHOP-1')}</p>` });
    await trigger({ page: { id: 'p1' } });
    const rec = await store.getPage('p1');
    expect(rec).toMatchObject({ state: 'ready', readyVersion: 3, fns: [{ fn: 'Place order', tickets: ['SHOP-1'] }] });
    expect(rec?.edit).toBeUndefined();
    expect(push).not.toHaveBeenCalled();
  });

  it('several functions: a new ticket goes to the function its title names, else to all; a removed one comes off; a kept one stays', async () => {
    await store.putPage(asRecord('p1', { fns: [fn('Add perfume', ['OS-1']), fn('Edit perfume', ['OS-2']), fn('Retire perfume')] }));
    site(
      { 2: `<p>Perfumes.</p><p>${macro('OS-1')} ${link('OS-2')}</p>`, 3: `<p>Perfumes.</p><p>${macro('OS-1')} ${link('OS-3')} ${link('OS-4')}</p>` },
      { 'OS-3': 'Retire Perfume from the catalog', 'OS-4': 'Clean up the catalog' },
    );
    await trigger({ page: { id: 'p1' } });
    expect((await store.getPage('p1'))?.fns?.map((f) => [f.fn, f.tickets])).toEqual([
      ['Add perfume', ['OS-1', 'OS-4']],
      ['Edit perfume', ['OS-4']],
      ['Retire perfume', ['OS-3', 'OS-4']],
    ]);
    expect(push).not.toHaveBeenCalled();
  });

  it('Jira can\'t say the titles: a new ticket goes to every function of the doc', async () => {
    await store.putPage(asRecord('p1', { fns: [fn('Add perfume'), fn('Edit perfume')] }));
    site({ 2: '<p>Perfumes.</p>', 3: `<p>Perfumes.</p>${link('OS-9')}` });
    vi.mocked(api.asUser().requestJira).mockResolvedValue({ ok: false, status: 400, json: async () => ({}) } as never);
    await trigger({ page: { id: 'p1' } });
    expect((await store.getPage('p1'))?.fns?.map((f) => f.tickets)).toEqual([['OS-9'], ['OS-9']]);
  });

  it('a link and a word changed in the same edit: the normal check runs', async () => {
    await store.putPage(asRecord('p1', { fns: [fn('Place order')] }));
    site({ 2: '<p>Orders have a total.</p>', 3: `<p>Orders have a total with tax.</p>${link('SHOP-1')}` });
    await trigger({ page: { id: 'p1' } });
    expect((await store.getPage('p1'))?.state).toBe('review');
    expect(push).toHaveBeenCalledWith({ body: { pageId: 'p1', kind: 'change' } });
  });
});
