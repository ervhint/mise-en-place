// U1: an edit to a ready doc becomes a change to review. Two ways in: Confluence's page-updated event, and Docs in This Space
// comparing versions (for an edit whose event never came, N-5). Both end in noticeEdit.
import { getPageInfo, userName } from './confluence';
import type { Version } from './confluence';
import { draftFor } from './mock';
import * as store from './store';

// Puts the doc's one draft (US-16) on "ready version → newest version". Returns the record as it is now.
export async function noticeEdit(rec: store.PageRecord, v: Version, app?: boolean): Promise<store.PageRecord> {
  const from = rec.readyVersion;
  if (from === undefined || v.number <= from) return rec; // not marked ready with a version, or no newer version
  if (rec.state !== 'ready' && !rec.draft) return rec; // Writing: nothing to watch
  if (rec.draft && rec.draft.page.toVersion >= v.number) return rec; // already seen
  const page = { title: rec.title, fromVersion: from, toVersion: v.number, editedBy: await userName(v.authorId, app), editedAt: v.createdAt };
  const next: store.PageRecord = rec.draft
    ? { ...rec, draft: { ...rec.draft, page } }
    : { ...rec, state: 'review', draft: draftFor(page) }; // ponytail: the rest of the draft is still the example until U5
  await store.putPage(next);
  return next;
}

// The page-updated trigger. The payload shape is checked on the site (U1 e2e): both spellings of the page id are accepted.
export async function trigger(event: { page?: { id?: string | number }; content?: { id?: string | number } }) {
  const id = String(event.page?.id ?? event.content?.id ?? '');
  const rec = id ? await store.getPage(id) : undefined;
  if (!rec || (await store.getNotReq()).includes(id)) return;
  const info = await getPageInfo(id, true);
  if (info?.version) await noticeEdit(rec, info.version, true);
}
