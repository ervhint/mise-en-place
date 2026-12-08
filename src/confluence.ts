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

// The page's words and tables (Confluence storage format) and the version they are from: the newest, or the one asked for.
// Asked as the app: the AI worker has no user.
export async function getPageBody(pageId: string, version?: number): Promise<PageInfo & { body: string }> {
  const res = await api
    .asApp()
    .requestConfluence(version ? route`/wiki/api/v2/pages/${pageId}?body-format=storage&version=${version}` : route`/wiki/api/v2/pages/${pageId}?body-format=storage`);
  if (!res.ok) throw new Error(`Couldn't read the page: Confluence answered ${res.status}`);
  const p = (await res.json()) as { title: string; spaceId: string | number; version?: Version; body?: { storage?: { value?: string } } };
  return { title: p.title, spaceId: String(p.spaceId), version: p.version, body: p.body?.storage?.value ?? '' };
}

// HTML entities as the characters they stand for.
export const decode = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// Cut 2 (8 Dec): a page as the AI reads it, at about a third of the storage format's size: one line per heading ("## …"),
// paragraph, list item ("- …") and table row (cells split by " | "); code blocks and Jira keys kept as text.
export const docText = (html: string) =>
  decode(
    html
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, code: string) => code.replace(/</g, '&lt;').replace(/>/g, '&gt;'))
      .replace(/<t([dh])\b[^>]*>([\s\S]*?)<\/t\1>/g, (_, __, cell: string) => `${cell.replace(/<[^>]+>/g, ' ')} | `) // a cell is one piece of text, even with paragraphs inside
      .replace(/<\/(p|h[1-6]|li|tr|div|pre|blockquote|table)>|<br\s*\/?>/g, '\n')
      .replace(/<h([1-6])\b[^>]*>/g, (_, n: string) => `${'#'.repeat(Number(n))} `)
      .replace(/<li\b[^>]*>/g, '\n- ')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').replace(/\s*\|\s*$/, '').trim())
    .filter((l) => l && l !== '-')
    .join('\n');

// The Jira tickets a page links: Jira macros and /browse/ links, each once, in page order.
export function ticketsIn(body: string): string[] {
  const keys = [...body.matchAll(/ac:name="key">([A-Z][A-Z0-9_]+-\d+)<|\/browse\/([A-Z][A-Z0-9_]+-\d+)/g)].map((m) => m[1] ?? m[2]);
  return [...new Set(keys)];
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
