// The only places that ask Jira: the projects a person can create tickets in, and the sample's tickets.
import api, { route } from '@forge/api';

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
