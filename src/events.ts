// U1: an edit to a ready doc becomes a change to review. Two ways in: Confluence's page-updated event, and Docs in This Space
// comparing versions (for an edit whose event never came, N-5). Both end in noticeEdit.
import { getPageInfo, userName } from './confluence';
import type { Version } from './confluence';
import { budgetLeft } from './ai';
import { startCheck } from './checkEdit';
import * as store from './store';

// Puts the doc's one edit (US-16) on "ready version → newest version" and starts its check (U5). Returns the record as it is now.
// An edit held for the budget is checked here once there is budget again (AC-5.4).
export async function noticeEdit(rec: store.PageRecord, v: Version, app?: boolean): Promise<store.PageRecord> {
  const from = rec.readyVersion;
  if (from === undefined || v.number <= from || rec.state === 'writing') return rec; // nothing to watch, or no newer version
  if (rec.edit && rec.edit.toVersion >= v.number) return rec.state === 'held' && (await budgetLeft()) ? startCheck(rec, rec.edit) : rec; // already seen
  return startCheck(rec, { title: rec.title, fromVersion: from, toVersion: v.number, editedBy: await userName(v.authorId, app), editedAt: v.createdAt });
}

// The page-updated trigger. The payload shape is checked on the site (U1 e2e): both spellings of the page id are accepted.
export async function trigger(event: { page?: { id?: string | number }; content?: { id?: string | number } }) {
  const id = String(event.page?.id ?? event.content?.id ?? '');
  const rec = id ? await store.getPage(id) : undefined;
  if (!rec || (await store.getNotReq()).includes(id)) return;
  const info = await getPageInfo(id, true);
  if (info?.version) await noticeEdit(rec, info.version, true);
}
