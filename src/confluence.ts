// The only places that ask Confluence about one page or one person.
import api, { route } from '@forge/api';

export type Version = { number: number; createdAt: string; authorId?: string };
export type PageInfo = { title: string; spaceId: string; version?: Version };

// `app` = a trigger has no signed-in person, so it asks as the app.
const as = (app?: boolean) => (app ? api.asApp() : api.asUser());

export async function getPageInfo(pageId: string, app?: boolean): Promise<PageInfo | null> {
  try {
    const res = await as(app).requestConfluence(route`/wiki/api/v2/pages/${pageId}`);
    if (res.ok) {
      const p = (await res.json()) as { title: string; spaceId: string | number; version?: Version };
      return { title: p.title, spaceId: String(p.spaceId), version: p.version };
    }
  } catch {
    // fall through
  }
  return null;
}

// The current page with exactly this title in a space, if there is one.
export async function findPage(spaceId: string, title: string): Promise<string | null> {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces/${spaceId}/pages?title=${title}&status=current&limit=1`);
  if (!res.ok) throw new Error(`Couldn't look for the page: Confluence answered ${res.status}`);
  const { results } = (await res.json()) as { results: { id: string }[] };
  return results[0] ? String(results[0].id) : null;
}

// A new page from Atlassian document format (ADF).
export async function createPage(spaceId: string, title: string, adf: object): Promise<string> {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ spaceId, status: 'current', title, body: { representation: 'atlas_doc_format', value: JSON.stringify(adf) } }),
  });
  if (!res.ok) throw new Error(`Couldn't create the page: Confluence answered ${res.status}`);
  return String(((await res.json()) as { id: string }).id);
}

export async function userName(accountId: string | undefined, app?: boolean): Promise<string> {
  if (!accountId) return 'Someone';
  try {
    const res = await as(app).requestConfluence(route`/wiki/api/v2/users-bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ accountIds: [accountId] }),
    });
    if (res.ok) {
      const { results } = (await res.json()) as { results: { publicName?: string; displayName?: string }[] };
      return results[0]?.publicName ?? results[0]?.displayName ?? 'Someone';
    }
  } catch {
    // fall through
  }
  return 'Someone';
}
