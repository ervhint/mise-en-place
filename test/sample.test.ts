// U2: Load Sample Data makes only what is missing. Each test makes up its own 3 pages and a fake Jira and Confluence.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { loadSample, type Known } from '../src/sampleLoad';
import { createSampleProject, listProjects } from '../src/jira';
import { handler } from '../src/resolvers';
import * as store from '../src/store';
import type { SamplePage } from '../src/sample';

const pages: SamplePage[] = ['Alpha', 'Beta', 'Gamma'].map((title) => ({ title, purpose: `${title} purpose`, steps: ['One'], rules: ['Rule'] }));
const o = { spaceId: 's1', projectKey: 'PRJ', accountId: 'acc1' };
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;
const no = (status: number) => ({ ok: false, status, json: async () => ({}) }) as never;

// A tiny Jira and Confluence that remember what is made in them.
let issues: { key: string; self: string; summary: string; assignee?: string; links: string[] }[];
let confPages: { id: string; title: string; body: string }[];
let refuseTicket: number | null; // the Nth ticket Jira refuses
let blindSearch: boolean; // Jira's search has not caught up yet
let projects: string[]; // Jira space keys that exist
let notAdmin: boolean; // Jira refuses to create a Jira space

beforeEach(() => {
  issues = [];
  confPages = [];
  refuseTicket = null;
  blindSearch = false;
  projects = ['PRJ'];
  notAdmin = false;
  vi.mocked(api.asUser().requestJira).mockImplementation(async (url, init) => {
    const u = decodeURIComponent((url as { value: string }).value);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (u.includes('/search/jql')) {
      const title = u.match(/summary ~ "\\"(.*)\\""/)?.[1];
      return ok({ issues: blindSearch ? [] : issues.filter((i) => i.summary === title).map((i) => ({ key: i.key, self: i.self, fields: { summary: i.summary } })) });
    }
    if (u.endsWith('/project') && init?.method === 'POST') {
      if (notAdmin) return no(403);
      if (projects.includes(body.key)) return no(400);
      projects.push(body.key);
      return ok({ key: body.key });
    }
    if (projects.some((k) => u.endsWith(`/project/${k}`))) return ok({ issueTypes: [{ id: '1', name: 'Task', subtask: false }, { id: '2', name: 'Story', subtask: false }] });
    if (u.endsWith('/issue')) {
      if (issues.length + 1 === refuseTicket) return no(403);
      const n = issues.length + 1;
      issues.push({ key: `PRJ-${n}`, self: `https://x.atlassian.net/rest/api/3/issue/${n}`, summary: body.fields.summary, assignee: body.fields.assignee?.accountId, links: [] });
      return ok({ key: `PRJ-${n}`, self: issues[n - 1].self });
    }
    const key = u.match(/issue\/([^/]+)\/remotelink/)?.[1];
    const issue = issues.find((i) => i.key === key)!;
    if (init?.method === 'POST') issue.links.push(body.object.url);
    return ok(init?.method === 'POST' ? {} : issue.links.map((url) => ({ object: { url } })));
  });
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url, init) => {
    const u = decodeURIComponent((url as { value: string }).value);
    if (init?.method === 'POST') {
      const b = JSON.parse(String(init.body));
      confPages.push({ id: `c${confPages.length + 1}`, title: b.title, body: b.body.value });
      return ok({ id: confPages.at(-1)!.id });
    }
    const title = u.match(/pages\?title=(.*?)&/)?.[1];
    return ok({ results: confPages.filter((p) => p.title === title).map((p) => ({ id: p.id })) });
  });
});

describe('Load Sample Data', () => {
  it('makes a ticket and a page for each, linked both ways, assigned to the person who clicked', async () => {
    const r = await loadSample(o, pages, {});
    expect(r).toEqual({ made: { pages: 3, tickets: 3 }, left: 0 });
    expect(issues.map((i) => i.summary)).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(issues.every((i) => i.assignee === 'acc1')).toBe(true);
    issues.forEach((i, n) => {
      expect(i.links).toEqual([`https://x.atlassian.net/wiki/pages/viewpage.action?pageId=${confPages[n].id}`]); // ticket → page
      expect(confPages[n].body).toContain(`https://x.atlassian.net/browse/${i.key}`); // page → ticket
    });
  });

  it('asked twice, makes nothing new the second time', async () => {
    await loadSample(o, pages, {});
    const r = await loadSample(o, pages, {}); // no memory of the first click: it finds them by title
    expect(r).toEqual({ made: { pages: 0, tickets: 0 }, left: 0 });
    expect(issues).toHaveLength(3);
    expect(confPages).toHaveLength(3);
    expect(issues.every((i) => i.links.length === 1)).toBe(true);
  });

  it('makes only the page that is missing', async () => {
    await loadSample(o, pages, {});
    confPages = confPages.filter((p) => p.title !== 'Beta');
    const r = await loadSample(o, pages, {});
    expect(r.made).toEqual({ pages: 1, tickets: 0 });
    expect(confPages).toHaveLength(3);
    expect(issues[1].links).toHaveLength(2); // the new page gets its own link; the dead one stays
  });

  it('says how far it got when Jira refuses, and the next click finishes without duplicates', async () => {
    refuseTicket = 3;
    const known: Known = {};
    const first = await loadSample(o, pages, known);
    expect(first).toMatchObject({ made: { pages: 2, tickets: 2 }, left: 1 });
    expect(first.error).toContain('403');
    refuseTicket = null;
    const second = await loadSample(o, pages, known);
    expect(second).toEqual({ made: { pages: 1, tickets: 1 }, left: 0 });
    expect(issues).toHaveLength(3);
    expect(confPages).toHaveLength(3);
  });

  it('trusts what it made a moment ago when Jira search has not caught up', async () => {
    const known: Known = {};
    await loadSample(o, pages, known);
    blindSearch = true;
    expect(await loadSample(o, pages, known)).toEqual({ made: { pages: 0, tickets: 0 }, left: 0 });
    expect(issues).toHaveLength(3);
  });

  it('creates tickets as Story when the project has it', async () => {
    await loadSample(o, pages.slice(0, 1), {});
    const call = vi.mocked(api.asUser().requestJira).mock.calls.find(([, init]) => init?.method === 'POST' && JSON.parse(String(init.body)).fields);
    expect(JSON.parse(String(call?.[1]?.body)).fields.issuetype).toEqual({ id: '2' });
  });
});

describe('the Jira project list', () => {
  it('lists the projects the person can create tickets in, across pages', async () => {
    vi.mocked(api.asUser().requestJira)
      .mockResolvedValueOnce(ok({ values: [{ key: 'A', name: 'Ay', extra: 1 }], isLast: false }))
      .mockResolvedValueOnce(ok({ values: [{ key: 'B', name: 'Bee' }], isLast: true }));
    expect(await listProjects()).toEqual([{ key: 'A', name: 'Ay' }, { key: 'B', name: 'Bee' }]);
    expect((vi.mocked(api.asUser().requestJira).mock.calls[0][0] as unknown as { value: string }).value).toContain('action=create');
  });
});

describe('a new Jira space for the sample', () => {
  const call = (payload: object) => handler({ call: { functionKey: 'loadSampleData', payload }, context: { extension: { space: { id: 's9' } }, accountId: 'acc1' } } as never, {} as never);
  const creates = () => vi.mocked(api.asUser().requestJira).mock.calls.filter(([u, init]) => init?.method === 'POST' && (u as unknown as { value: string }).value.endsWith('/project'));

  it('takes the next number when the key is taken, with the person who clicked as lead', async () => {
    projects.push('MEPS');
    expect(await createSampleProject('acc1')).toBe('MEPS2');
    expect(JSON.parse(String(creates().at(-1)![1]!.body))).toMatchObject({ key: 'MEPS2', name: 'Mise en Place Sample 2', leadAccountId: 'acc1' });
  });

  it('is made once per space: a second click uses it again', async () => {
    await call({ project: 'new' });
    await call({ project: 'new' });
    expect(creates()).toHaveLength(1);
    expect(await store.getSample('s9')).toMatchObject({ project: 'MEPS', made: true, done: true });
  });

  it('says so when Jira refuses to create it, and makes nothing', async () => {
    notAdmin = true;
    expect(await call({ project: 'new' })).toEqual({ noNewSpace: true });
    expect(issues).toHaveLength(0);
    expect(confPages).toHaveLength(0);
  });

  it('remembers that step 5 was clicked, for this space only', async () => {
    const view = (key: string, space: string) => handler({ call: { functionKey: key, payload: {} }, context: { extension: { space: { id: space } }, accountId: 'acc1' } } as never, {} as never);
    await call({ project: 'new' });
    expect((await view('getSpaceView', 's9')) as { sawComment: boolean }).toMatchObject({ sawComment: false });
    await view('sawComment', 's9');
    expect((await view('getSpaceView', 's9')) as { sawComment: boolean }).toMatchObject({ sawComment: true });
    expect(await store.getSample('s9')).toMatchObject({ project: 'MEPS', done: true, sawComment: true });
  });
});
