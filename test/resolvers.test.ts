// T-0.1: a screen call goes through the real resolver, with Forge storage and Confluence mocked.
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { bylineProps, handler } from '../src/resolvers';
import * as store from '../src/store';

// What a screen's invoke(functionKey, payload) reaches in Forge.
const call = (functionKey: string, payload: object, context: object) => handler({ call: { functionKey, payload }, context } as never, {} as never);
// A page asked for by id answers with its space ('100' unless the test says otherwise); any other call answers `body`.
const confluenceAnswers = (body: unknown, spaceOfPage = '100') =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const page = (url as { value: string }).value.match(/^\/wiki\/api\/v2\/pages\/(\w+)$/);
    return { ok: true, status: 200, json: async () => (page ? { title: `Page ${page[1]}`, spaceId: spaceOfPage } : body) } as never;
  });

const space = { extension: { space: { id: '100' } } };

describe('resolvers with Forge mocked', () => {
  it('Docs in This Space lists the pages Confluence returns in title order, with their real titles', async () => {
    confluenceAnswers({ results: [{ id: 2, title: 'Page B' }, { id: 1, title: 'Page A' }] });
    await call('setNotReq', { pageId: '2', on: true }, space);

    expect(await call('listDocs', {}, space)).toEqual([
      { pageId: '1', title: 'Page A', state: 'writing', notReq: false },
      { pageId: '2', title: 'Page B', state: 'writing', notReq: true },
    ]);
    expect(await bylineProps({ extension: { content: { id: 2 } } })).toEqual({
      title: 'Mise en Place: Not a Requirement Spec',
      tooltip: "You moved this page to Not Requirement Specs, so Mise en Place doesn't learn it.",
    });
  });

  it('starts every test with empty storage', async () => {
    expect(await bylineProps({ extension: { content: { id: 2 } } })).toMatchObject({ title: 'Mise en Place: Writing' });
  });

  // Security review, 9 Dec: a window may only work on a page of the space it was opened in, that the person can open.
  it("refuses a page from another space, or one the person cannot open, and another space's question", async () => {
    confluenceAnswers({ results: [] }, 'other-space');
    await expect(call('readPage', { pageId: '7' }, space)).rejects.toThrow('Not allowed');
    await expect(call('getPageView', { pageId: '7' }, space)).rejects.toThrow('Not allowed');
    await expect(call('setNotReq', { pageId: '7', on: true }, space)).rejects.toThrow('Not allowed');
    vi.mocked(api.asUser().requestConfluence).mockResolvedValue({ ok: false, status: 404, json: async () => ({}) } as never); // can't open it
    await expect(call('saveLearned', { pageId: '7', fns: [] }, space)).rejects.toThrow('Not allowed');

    await store.putQuestion({ id: 'q1', spaceId: 'other-space', pageId: '7', doc: 'Doc', text: 'Why?', at: '2026-12-09T00:00:00.000Z' });
    expect(await call('answerQuestion', { id: 'q1', action: 'Not Needed' }, space)).toEqual({ ok: false });
    expect(await store.getAnswer('q1')).toBeUndefined();
  });

  it('works on a page of its own space', async () => {
    confluenceAnswers({ results: [] });
    expect(await call('getPageView', { pageId: '7' }, space)).toMatchObject({ pageId: '7', state: 'writing' });
  });

  // Code review, 9 Dec: Traceability counts a doc's posted changes by page, so a renamed doc keeps them.
  it("counts a renamed doc's posted changes", async () => {
    await store.putPage({ pageId: '7', spaceId: '100', title: 'New name', state: 'ready', readyVersion: 2, fns: [{ fn: 'Do it', tickets: [], rows: [{ entity: 'Thing', field: '', letters: ['C'] }] }] });
    await store.addChange({ at: '2026-12-09T00:00:00.000Z', spaceId: '100', pageId: '7', title: 'Old name', fromVersion: 1, toVersion: 2, headline: 'h', why: '', decidedBy: 'Bea', tickets: [], outcome: 'Posted' });
    const view = (await call('getSpaceView', {}, space)) as { functions: { title: string; changes: number }[] };
    expect(view.functions).toEqual([expect.objectContaining({ title: 'New name', changes: 1 })]);
  });
});
