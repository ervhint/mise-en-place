// U1: an edit to a ready doc becomes a change to review. Two ways in: Confluence's page-updated event, and Docs in This Space
// comparing versions (for an edit whose event never came, N-5). Both end in noticeEdit.
import { getPageBody, getPageInfo, ticketsIn, userName } from './confluence';
import type { Version } from './confluence';
import { budgetLeft } from './ai';
import { startCheck } from './checkEdit';
import { titlesOf } from './jira';
import type { Learned } from './types';
import * as store from './store';

// Puts the doc's one edit (US-16) on "ready version → newest version" and starts its check (U5). Returns the record as it is now.
// An edit held for the budget is checked here once there is budget again (AC-5.4).
export async function noticeEdit(rec: store.PageRecord, v: Version, app?: boolean): Promise<store.PageRecord> {
  const from = rec.readyVersion;
  if (from === undefined || v.number <= from || rec.state === 'writing') return rec; // nothing to watch, or no newer version
  if (rec.edit && rec.edit.toVersion >= v.number) return rec.state === 'held' && (await budgetLeft()) ? startCheck(rec, rec.edit) : rec; // already seen
  const fns = await linksOnly(rec, from, v.number, app).catch(() => null); // can't tell: the normal check runs
  if (fns) {
    const next: store.PageRecord = { ...rec, state: 'ready', fns, readyVersion: v.number, edit: undefined, draft: undefined, checkAt: undefined };
    await store.putPage(next);
    return next;
  }
  return startCheck(rec, { title: rec.title, fromVersion: from, toVersion: v.number, editedBy: await userName(v.authorId, app), editedAt: v.createdAt });
}

// The doc's words without its Jira links (Jira macros and /browse/ links) and without markup.
const words = (body: string) =>
  body
    .replace(/<ac:structured-macro[^>]*ac:name="jira"[\s\S]*?<\/ac:structured-macro>/g, ' ')
    .replace(/<a [^>]*\/browse\/[A-Z][A-Z0-9_]+-\d+[^>]*>[\s\S]*?<\/a>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// An edit that only added or removed Jira links needs no AI: the functions' new tickets, or null for a normal check.
// A kept ticket stays where it was; a removed one comes off; a new one goes to the function its title names, else to every function.
async function linksOnly(rec: store.PageRecord, from: number, to: number, app?: boolean): Promise<Learned[] | null> {
  if (!rec.fns?.length) return null;
  const [before, after] = await Promise.all([getPageBody(rec.pageId, from), getPageBody(rec.pageId, to)]);
  const keys = ticketsIn(after.body);
  if (keys.join() === ticketsIn(before.body).join() || words(before.body) !== words(after.body)) return null;
  const had = new Set(rec.fns.flatMap((f) => f.tickets));
  const added = keys.filter((k) => !had.has(k));
  const titles = await titlesOf(added, app).catch(() => ({}) as Record<string, string>);
  const named = (k: string) => rec.fns!.filter((f) => titles[k]?.toLowerCase().includes(f.fn.toLowerCase()));
  return rec.fns.map((f) => ({
    ...f,
    tickets: keys.filter((k) => (had.has(k) ? f.tickets.includes(k) : !named(k).length || named(k).includes(f))),
  }));
}

// The page-updated trigger. The payload shape is checked on the site (U1 e2e): both spellings of the page id are accepted.
export async function trigger(event: { page?: { id?: string | number }; content?: { id?: string | number } }) {
  const id = String(event.page?.id ?? event.content?.id ?? '');
  const rec = id ? await store.getPage(id) : undefined;
  if (!rec || (await store.getNotReq()).includes(id)) return;
  const info = await getPageInfo(id, true);
  if (info?.version) await noticeEdit(rec, info.version, true);
}
