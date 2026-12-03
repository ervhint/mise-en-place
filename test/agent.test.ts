// U8: the Rovo agent's one action. It only reads (T-8.3), and only the spaces the person can see.
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { kvs } from '@forge/kvs';
import { readProject } from '../src/agent';
import * as store from '../src/store';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;
const base = 'https://example.atlassian.net/wiki';

async function twoSpaces() {
  await store.putPage({
    pageId: 'p1',
    spaceId: 's1',
    title: 'Ship order',
    state: 'ready',
    readyBy: 'Dana Reyes',
    readyVersion: 3,
    fns: [{ fn: 'Ship order', purpose: 'Sends the parcel', tickets: ['SHOP-7'], rows: [{ entity: 'Order', field: 'Address', letters: ['R'], alias: 'delivery address' }] }],
  });
  await store.putPage({ pageId: 'p2', spaceId: 's1', title: 'Draft notes', state: 'writing' });
  await store.putPage({ pageId: 'p3', spaceId: 's2', title: 'Pay invoice', state: 'ready', readyBy: 'Lee Park', fns: [{ fn: 'Pay invoice', tickets: [], rows: [] }] });
  await store.addChange({ at: '2026-12-01T10:00:00.000Z', spaceId: 's1', pageId: 'p1', title: 'Ship order', fromVersion: 2, toVersion: 3, headline: 'Address gets a postcode', why: 'Courier asked', decidedBy: 'Dana Reyes', tickets: ['SHOP-7'], outcome: 'Posted' });
  await store.putQuestion({ id: 'q1', spaceId: 's1', pageId: 'p1', doc: 'Ship order', text: 'Can a parcel go to two addresses?', at: '2026-12-01T09:00:00.000Z' });
  await store.putAnswer('q1', { status: 'Waiting', askedAt: '2026-12-01T11:00:00.000Z' });
  await store.putQuestion({ id: 'q2', spaceId: 's1', pageId: 'p1', doc: 'Ship order', text: 'Not asked yet', at: '2026-12-01T09:00:00.000Z' });
}

// Confluence lists only the spaces the person can see; here, s1 alone.
const seesOnlyS1 = () => vi.mocked(api.asUser().requestConfluence).mockResolvedValue(ok({ results: [{ id: 's1', key: 'SHOP', name: 'Shop' }], _links: { base } }));

describe('the agent reads a project (AC-8.1)', () => {
  it('gives each learned doc with links, its functions and data, the change log and the waiting questions, for the spaces the person can see', async () => {
    await twoSpaces();
    seesOnlyS1();
    expect(await readProject({})).toEqual({
      projects: [
        {
          space: 'Shop',
          spaceKey: 'SHOP',
          docs: [
            {
              title: 'Ship order',
              link: `${base}/pages/viewpage.action?pageId=p1`,
              state: 'Ready, Watching for Changes',
              readyBy: 'Dana Reyes',
              readyVersion: 3,
              functions: [
                {
                  name: 'Ship order',
                  purpose: 'Sends the parcel',
                  tickets: [{ key: 'SHOP-7', link: 'https://example.atlassian.net/browse/SHOP-7' }],
                  data: [{ table: 'Order', field: 'Address', otherName: 'delivery address', letters: ['R'] }],
                },
              ],
            },
          ],
          notLearned: ['Draft notes'],
          changeLog: [{ at: '2026-12-01T10:00:00.000Z', doc: 'Ship order', versions: '2 → 3', headline: 'Address gets a postcode', why: 'Courier asked', decidedBy: 'Dana Reyes', outcome: 'Posted', tickets: ['SHOP-7'] }],
          waitingForClient: [{ doc: 'Ship order', question: 'Can a parcel go to two addresses?', askedAt: '2026-12-01T11:00:00.000Z' }],
        },
      ],
    });
  });

  it('keeps to the space named in the question, by key or name', async () => {
    await twoSpaces();
    vi.mocked(api.asUser().requestConfluence).mockResolvedValue(
      ok({ results: [{ id: 's1', key: 'SHOP', name: 'Shop' }, { id: 's2', key: 'BILL', name: 'Billing' }], _links: { base } }),
    );
    const { projects } = (await readProject({ space: 'billing' })) as { projects: { spaceKey: string }[] };
    expect(projects.map((p) => p.spaceKey)).toEqual(['BILL']);
  });

  it('keeps to the space the person is in when Rovo says so', async () => {
    await twoSpaces();
    vi.mocked(api.asUser().requestConfluence).mockResolvedValue(
      ok({ results: [{ id: 's1', key: 'SHOP', name: 'Shop' }, { id: 's2', key: 'BILL', name: 'Billing' }], _links: { base } }),
    );
    const { projects } = (await readProject({ context: { confluence: { spaceId: '2' } } } as never)) as { projects: unknown[] };
    expect(projects).toHaveLength(2); // an unknown space id: everything the person can see
    const one = (await readProject({ context: { confluence: { spaceId: 's2' } } })) as { projects: { spaceKey: string }[] };
    expect(one.projects.map((p) => p.spaceKey)).toEqual(['BILL']);
  });
});

describe('the agent only reads (T-8.3, AC-8.3)', () => {
  it('changes nothing in storage, Confluence or Jira', async () => {
    await twoSpaces();
    seesOnlyS1();
    const set = vi.spyOn(kvs, 'set');
    const del = vi.spyOn(kvs, 'delete');
    await readProject({});
    expect(set).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
    for (const [, init] of vi.mocked(api.asUser().requestConfluence).mock.calls) expect((init as { method?: string } | undefined)?.method ?? 'GET').toBe('GET');
    expect(api.asUser().requestJira).not.toHaveBeenCalled();
  });
});
