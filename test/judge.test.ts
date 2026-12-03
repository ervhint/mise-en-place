// U7: ready for a judge. T-7.4 (100 learned docs answer fast, in batches) and AC-7.3 (Reset Everything only in development).
import { describe, expect, it, vi } from 'vitest';
import api, { getAppContext } from '@forge/api';
import { handler } from '../src/resolvers';
import * as store from '../src/store';

const space = { extension: { space: { id: 's1' } } };
const call = (functionKey: string) => handler({ call: { functionKey, payload: {} }, context: space } as never, {} as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;

describe('the app page with 100 learned docs (T-7.4)', () => {
  it('answers in under 5 s, with one Jira call for all 100 tickets and none to Confluence', async () => {
    for (let i = 0; i < 100; i++)
      await store.putPage({
        pageId: `p${i}`,
        spaceId: 's1',
        title: `Doc ${i}`,
        state: 'ready',
        fns: [{ fn: `Function ${i}`, purpose: '', tickets: [`T-${i}`], rows: [{ entity: 'Order', field: 'Total', letters: ['R'] }] }],
      });
    vi.mocked(api.asUser().requestJira).mockResolvedValue(ok({ issues: [] }));

    const started = Date.now();
    const view = (await call('getSpaceView')) as { functions: unknown[] };
    expect(Date.now() - started).toBeLessThan(5000);
    expect(view.functions).toHaveLength(100);
    expect(api.asUser().requestJira).toHaveBeenCalledTimes(1);
    expect(api.asUser().requestConfluence).not.toHaveBeenCalled();
  });
});

describe('Reset Everything (AC-7.3)', () => {
  it('empties storage in development', async () => {
    await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Doc', state: 'writing' });
    expect(await call('resetAll')).toEqual({ ok: true });
    expect(await store.getPage('p1')).toBeUndefined();
  });

  it('does nothing outside development, so a judge can never wipe the app', async () => {
    vi.mocked(getAppContext).mockReturnValueOnce({ environmentType: 'PRODUCTION' } as never);
    await store.putPage({ pageId: 'p1', spaceId: 's1', title: 'Doc', state: 'writing' });
    expect(await call('resetAll')).toEqual({ ok: false });
    expect(await store.getPage('p1')).toBeDefined();
  });

  it('Back to Writing, the last prototype control, is gone', async () => {
    await expect(call('resetPage')).rejects.toThrow();
  });
});
