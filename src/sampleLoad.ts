// Load Sample Data: for each sample page, one ticket and one page, linked both ways. Only what is missing is made (US-32).
import { createPage, findPage } from './confluence';
import { createIssue, ensureLink, findIssue, issueTypeId } from './jira';
import type { SamplePage } from './sample';

// What an earlier click already made, by page title. The searches can lag a few seconds, so this is checked first.
export type Known = Record<string, { key: string; self: string; pageId?: string }>;
export type LoadResult = { made: { pages: number; tickets: number }; left: number; error?: string };

const text = (t: string) => ({ type: 'text', text: t });
const para = (...content: object[]) => ({ type: 'paragraph', content });
const heading = (t: string) => ({ type: 'heading', attrs: { level: 2 }, content: [text(t)] });
const list = (type: 'bulletList' | 'orderedList', items: string[]) => ({ type, content: items.map((i) => ({ type: 'listItem', content: [para(text(i))] })) });
const cell = (type: string, t: string) => ({ type, content: [para(...(t ? [text(t)] : []))] });
const table = (rows: string[][]) => ({ type: 'table', content: rows.map((r, i) => ({ type: 'tableRow', content: r.map((c) => cell(i ? 'tableCell' : 'tableHeader', c)) })) });

// The page: Purpose, its ticket, Steps, Field table (when it has one), Rules.
export const pageBody = (p: SamplePage, ticket: { key: string; url: string }) => ({
  type: 'doc',
  version: 1,
  content: [
    heading('Purpose'),
    para(text(p.purpose)),
    para(text('Jira ticket: '), { type: 'text', text: ticket.key, marks: [{ type: 'link', attrs: { href: ticket.url } }] }),
    heading('Steps'),
    list('orderedList', p.steps),
    ...(p.fields ? [heading('Field table'), table(p.fields)] : []),
    heading('Rules'),
    list('bulletList', p.rules),
  ],
});

// ponytail: one call does every page in turn, about 3 s each, and Forge ends a call at 25 s: fine for 5 pages, a much bigger sample
// has to stop at a time limit and say "click again" (the big sample set, PLAN "For P7").
// Stops at the first refusal and says how far it got; `known` is filled in as it goes, so the caller can save it either way.
export async function loadSample(o: { spaceId: string; projectKey: string; accountId?: string }, pages: SamplePage[], known: Known): Promise<LoadResult> {
  const made = { pages: 0, tickets: 0 };
  let left = pages.length;
  try {
    let typeId = '';
    for (const p of pages) {
      let item = known[p.title];
      if (!item) {
        const found = await findIssue(o.projectKey, p.title);
        if (found) item = found;
        else {
          typeId ||= await issueTypeId(o.projectKey);
          item = await createIssue({ projectKey: o.projectKey, typeId, title: p.title, description: p.purpose, accountId: o.accountId });
          made.tickets++;
        }
        known[p.title] = item;
      }
      const site = new URL(item.self).origin;
      if (!item.pageId) {
        item.pageId = (await findPage(o.spaceId, p.title)) ?? undefined;
        if (!item.pageId) {
          item.pageId = await createPage(o.spaceId, p.title, pageBody(p, { key: item.key, url: `${site}/browse/${item.key}` }));
          made.pages++;
        }
      }
      await ensureLink(item.key, `${site}/wiki/pages/viewpage.action?pageId=${item.pageId}`, p.title);
      left--;
    }
  } catch (e) {
    return { made, left, error: e instanceof Error ? e.message : String(e) };
  }
  return { made, left };
}
