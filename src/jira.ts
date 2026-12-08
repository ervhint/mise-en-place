// The only places that ask Jira: the projects a person can create tickets in, and the sample's tickets.
import api, { route } from '@forge/api';
import type { Person } from './types';

type Res = { ok: boolean; status: number; json: () => Promise<unknown> };
export type Project = { key: string; name: string };
export type Issue = { key: string; self: string };

async function read<T>(res: Res, what: string): Promise<T> {
  if (!res.ok) throw new Error(`${what}: Jira answered ${res.status}`);
  return (await res.json()) as T;
}
const json = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });

// Projects the person can create tickets in (all of them: follows Jira's pages).
export async function listProjects(): Promise<Project[]> {
  const out: Project[] = [];
  for (let from = 0; ; ) {
    const res = await api.asUser().requestJira(route`/rest/api/3/project/search?action=create&orderBy=name&maxResults=50&startAt=${from}`);
    const body = await read<{ values: Project[]; isLast: boolean }>(res, "Couldn't list the Jira spaces");
    out.push(...body.values.map((p) => ({ key: p.key, name: p.name })));
    if (body.isLast || !body.values.length) return out;
    from += body.values.length;
  }
}

// Get Started: a new Jira space for the sample, a Kanban like the example project's. Jira lets only a Jira admin do this.
// A key or name already taken (Jira answers 400) gets the next number: MEPS, MEPS2... up to MEPS9.
export async function createSampleProject(accountId: string): Promise<string> {
  for (let n = 1; n < 10; n++) {
    const no = n === 1 ? '' : String(n);
    const res = await api.asUser().requestJira(
      route`/rest/api/3/project`,
      json({ key: `MEPS${no}`, name: `Mise en Place Sample${no && ' ' + no}`, leadAccountId: accountId, projectTypeKey: 'software', projectTemplateKey: 'com.pyxis.greenhopper.jira:gh-simplified-kanban-classic', assigneeType: 'UNASSIGNED' }),
    );
    if (res.status !== 400) return (await read<{ key: string }>(res, "Couldn't create the Jira space")).key;
  }
  throw new Error("Couldn't create the Jira space: every name is taken");
}

// "Story" if the project has it, else its first ticket type that isn't a sub-task.
export async function issueTypeId(projectKey: string): Promise<string> {
  const res = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`);
  const { issueTypes } = await read<{ issueTypes: { id: string; name: string; subtask: boolean }[] }>(res, "Couldn't read the Jira space");
  const types = issueTypes.filter((t) => !t.subtask);
  const found = types.find((t) => t.name === 'Story') ?? types[0];
  if (!found) throw new Error('This Jira space has no ticket type to create');
  return found.id;
}

// A ticket in the project whose summary is exactly this title.
export async function findIssue(projectKey: string, title: string): Promise<Issue | null> {
  const jql = `project = "${projectKey}" AND summary ~ ${JSON.stringify(JSON.stringify(title))}`;
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=50`);
  const { issues } = await read<{ issues: { key: string; self: string; fields: { summary: string } }[] }>(res, "Couldn't look for the ticket");
  const hit = issues.find((i) => i.fields.summary === title);
  return hit ? { key: hit.key, self: hit.self } : null;
}

export async function createIssue(f: { projectKey: string; typeId: string; title: string; description: string; accountId?: string }): Promise<Issue> {
  const fields = {
    project: { key: f.projectKey },
    issuetype: { id: f.typeId },
    summary: f.title,
    description: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: f.description }] }] },
    ...(f.accountId ? { assignee: { accountId: f.accountId } } : {}), // the person who clicked: they get Jira's notification (PLAN §6 Q9)
  };
  const res = await api.asUser().requestJira(route`/rest/api/3/issue`, json({ fields }));
  const { key, self } = await read<Issue>(res, "Couldn't create the ticket");
  return { key, self };
}

// The ticket links to its page, once.
export async function ensureLink(key: string, url: string, title: string) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/remotelink`);
  const links = await read<{ object?: { url?: string } }[]>(res, "Couldn't read the ticket's links");
  if (links.some((l) => l.object?.url === url)) return;
  await read(await api.asUser().requestJira(route`/rest/api/3/issue/${key}/remotelink`, json({ object: { url, title } })), "Couldn't link the ticket to its page");
}

// ---- U6: the people on tickets, and the comment ----
type Who = { accountId: string; displayName: string; accountType?: string };

// Everyone to tell on these tickets (AC-6.1): whoever is or was assigned (Jira's history) and the watchers, once each.
// A person on several tickets is one row with all of them; Assignee wins over Watcher. Three calls a ticket, all at once.
export async function peopleOn(keys: string[]): Promise<Person[]> {
  const out = new Map<string, Person>();
  const add = (w: Who | null | undefined, role: Person['role'], key: string) => {
    if (!w?.accountId || w.accountType === 'app') return;
    const p = out.get(w.accountId) ?? { accountId: w.accountId, name: w.displayName, role, tickets: [] };
    if (role === 'Assignee') p.role = 'Assignee';
    if (!p.tickets.includes(key)) p.tickets.push(key);
    out.set(w.accountId, p);
  };
  await Promise.all(
    keys.map(async (key) => {
      const ask = async <T>(res: Promise<Res>, what: string) => read<T>(await res, what);
      const [now, log, watchers] = await Promise.all([
        ask<{ fields: { assignee: Who | null } }>(api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=assignee`), "Couldn't read the ticket"),
        // ponytail: the first 100 changes of a ticket's history; page it if a ticket has more
        ask<{ values: { items: { field: string; to?: string; toString?: string }[] }[] }>(api.asUser().requestJira(route`/rest/api/3/issue/${key}/changelog?maxResults=100`), "Couldn't read the ticket's history"),
        ask<{ watchers: Who[] }>(api.asUser().requestJira(route`/rest/api/3/issue/${key}/watchers`), "Couldn't read the ticket's watchers"),
      ]);
      add(now.fields.assignee, 'Assignee', key);
      for (const v of log.values) for (const i of v.items) if (i.field === 'assignee' && i.to) add({ accountId: i.to, displayName: i.toString ?? '' }, 'Assignee', key);
      for (const w of watchers.watchers) add(w, 'Watcher', key);
    }),
  );
  for (const p of out.values()) p.tickets.sort();
  return [...out.values()].filter((p) => p.name).sort((a, b) => a.name.localeCompare(b.name));
}

// Who is assigned now, per ticket, for Traceability: one search for all of them, 100 at a time.
export async function assigneesOf(keys: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (let i = 0; i < keys.length; i += 100) {
    const jql = `key in (${keys.slice(i, i + 100).join(',')})`;
    const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=assignee&maxResults=100`);
    const { issues } = await read<{ issues: { key: string; fields: { assignee: Who | null } }[] }>(res, "Couldn't read the tickets");
    for (const x of issues) if (x.fields.assignee) out[x.key] = x.fields.assignee.displayName;
  }
  return out;
}

// One comment on one ticket, posted as the person who clicked.
// Each ticket's title (summary). Asked as the app from the page-updated trigger, which has no signed-in person.
export async function titlesOf(keys: string[], app?: boolean): Promise<Record<string, string>> {
  if (!keys.length) return {};
  const jql = `key in (${keys.join(',')})`; // ponytail: one search, up to 100 tickets added in one edit
  const res = await (app ? api.asApp() : api.asUser()).requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=100`);
  const { issues } = await read<{ issues: { key: string; fields: { summary: string } }[] }>(res, "Couldn't read the tickets");
  return Object.fromEntries(issues.map((x) => [x.key, x.fields.summary]));
}

export async function addComment(key: string, body: object) {
  await read(await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, json({ body })), `Couldn't comment on ${key}`);
}
