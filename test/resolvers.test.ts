// T-0.1: a screen call goes through the real resolver, with Forge storage and Confluence mocked.
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { bylineProps, handler } from '../src/resolvers';

// What a screen's invoke(functionKey, payload) reaches in Forge.
const call = (functionKey: string, payload: object, context: object) => handler({ call: { functionKey, payload }, context } as never, {} as never);
const confluenceAnswers = (body: unknown) =>
  vi.mocked(api.asUser().requestConfluence).mockResolvedValue({ ok: true, status: 200, json: async () => body } as never);

const space = { extension: { space: { id: '100' } } };

describe('resolvers with Forge mocked', () => {
  it('Docs in This Space lists the pages Confluence returns in title order, titles shown as {pageTitle} (rule 27)', async () => {
    confluenceAnswers({ results: [{ id: 2, title: 'Page B' }, { id: 1, title: 'Page A' }] });
    await call('setNotReq', { pageId: '2', on: true }, space);

    expect(await call('listDocs', {}, space)).toEqual([
      { pageId: '1', title: '{pageTitle}', state: 'writing', notReq: false },
      { pageId: '2', title: '{pageTitle}', state: 'writing', notReq: true },
    ]);
    expect(await bylineProps({ extension: { content: { id: 2 } } })).toEqual({
      title: 'Mise en Place: Not a Requirement Spec',
      tooltip: "You moved this page to Not Requirement Specs, so Mise en Place doesn't learn it.",
    });
  });

  it('starts every test with empty storage', async () => {
    expect(await bylineProps({ extension: { content: { id: 2 } } })).toMatchObject({ title: 'Mise en Place: Writing' });
  });
});
