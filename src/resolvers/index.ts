// The backend the screens call with invoke(). P4: real page titles and storage, mock AI and mock posting.
import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { BA, buildMatrix, docForTitle, draftFor, gapQuestionsFor, learnedFor, questionsFor, ticketPeople } from '../mock';
import * as store from '../store';
import { notReqText, notReqTip, stateText, stateTip } from '../types';
import type { Draft, Flags, FnRow, Learned, PageState, PageView, SpaceView } from '../types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const CAP = 15;

type Ctx = { extension?: { content?: { id?: string | number } } };
const contentId = (context: Ctx) => String(context.extension?.content?.id ?? '');
// The page a window works on: the one it names (from the app page), else the page it's on.
const pageOf = (payload: unknown, context: Ctx) => (payload as { pageId?: string } | undefined)?.pageId || contentId(context);

async function getPageInfo(pageId: string): Promise<{ title: string; version?: number } | null> {
  try {
    const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${pageId}`);
    if (res.ok) {
      const p = (await res.json()) as { title: string; version?: { number?: number } };
      return { title: p.title, version: p.version?.number };
    }
  } catch {
    // fall through
  }
  return null;
}
const pageTitle = async (pageId: string) => (await getPageInfo(pageId))?.title ?? 'This page';

// Records saved before the clinic data shape (2026-11-19) can't be read: treat them as not learned yet.
const current = (l?: Learned) => !!l && l.rows.every((r) => !!r.entity && Array.isArray(r.letters));

// Docs learned before the purpose was kept (before 3.6): fill it from the sample doc.
const withPurpose = (l: Learned, doc: store.PageRecord['doc']): Learned => (l.purpose ? l : { ...l, purpose: learnedFor(doc).purpose });

// Finds or creates the app's record for a page.
async function ensurePage(pageId: string) {
  const found = await store.getPage(pageId);
  if (found && found.learned && !current(found.learned)) {
    const fresh: store.PageRecord = { pageId, title: found.title, doc: found.doc, state: 'writing' };
    await store.putPage(fresh);
    return fresh;
  }
  if (found) return found;
  const title = await pageTitle(pageId);
  const taken = (await store.allPages()).map((p) => p.doc);
  const rec: store.PageRecord = { pageId, title, doc: docForTitle(title, taken), state: 'writing' };
  await store.putPage(rec);
  return rec;
}

async function budget(flags: Flags) {
  const learned = (await store.allPages()).filter((p) => p.state !== 'writing').length;
  return { used: flags.budgetUsed ? CAP : Math.round((0.18 + learned * 0.09) * 100) / 100, cap: CAP };
}

const resolver = new Resolver();

// ---- The item under the page title and its window ----

resolver.define('getPageView', async ({ payload, context }): Promise<PageView> => {
  const rec = await ensurePage(pageOf(payload, context));
  // Drafts saved before "Maybe Affected" (3.51) have no maybe list: fill it from the mock.
  // ponytail: drafts saved before 3.53 lack `maybe` and each function's `data`; refresh them from the mock (P6 drafts come from the AI).
  const fresh = rec.draft && draftFor(rec.title);
  const draft = rec.draft && fresh ? { ...rec.draft, maybe: rec.draft.maybe ?? fresh.maybe, affected: rec.draft.affected.map((a) => ({ ...a, data: a.data ?? fresh.affected.find((f) => f.key === a.key)?.data ?? '' })) } : rec.draft;
  return { ...rec, readyBy: rec.readyBy ?? BA, draft, learned: rec.learned && withPurpose(rec.learned, rec.doc), flags: await store.getFlags() };
});

resolver.define('readPage', async ({ payload, context }) => {
  const rec = await ensurePage(pageOf(payload, context));
  const flags = await store.getFlags();
  if (flags.budgetUsed) return { error: 'budget' };
  await wait(2500);
  if (flags.aiFails) return { error: 'ai' };
  if (flags.nothingFound) return { error: 'none' };
  const learned = learnedFor(rec.doc);
  return { learned };
});

resolver.define('saveLearned', async ({ payload, context }) => {
  const rec = await ensurePage(pageOf(payload, context));
  // The page's real version in Confluence at the moment it is marked ready.
  const readyVersion = (await getPageInfo(rec.pageId))?.version;
  await store.putPage({ ...rec, state: 'ready', learned: (payload as { learned: Learned }).learned, readyVersion, readyBy: BA, readyAt: new Date().toISOString() });
  return { ok: true };
});

// A decided draft: the edited version becomes the ready version, set by whoever decided.
const nextReady = (rec: store.PageRecord): store.PageRecord => ({
  ...rec,
  state: 'ready',
  draft: undefined,
  readyVersion: rec.draft?.page.toVersion ?? rec.readyVersion,
  readyBy: rec.draft?.reviewer ?? rec.readyBy,
  readyAt: new Date().toISOString(),
});

// The change log entry for a decided draft (step 3: what changed, why, who decided, who was told).
const logEntry = (d: Draft, outcome: 'Posted' | 'Nobody Told', tickets: string[], why: string) =>
  store.addChange({
    at: new Date().toISOString(),
    title: d.page.title,
    fromVersion: d.page.fromVersion,
    toVersion: d.page.toVersion,
    headline: d.headline,
    why,
    decidedBy: d.reviewer,
    tickets,
    outcome,
  });

resolver.define('postDraft', async ({ payload, context }) => {
  const { keys, attempt, all, why } = payload as { keys: string[]; attempt: number; all?: string[]; why?: string };
  const rec = await ensurePage(pageOf(payload, context));
  const flags = await store.getFlags();
  await wait(2000);
  if (flags.postFails && attempt === 1 && keys.length > 1) {
    const posted = keys.slice(0, -1);
    if (rec.draft) await store.putPage({ ...rec, draft: { ...rec.draft, posted: [...(rec.draft.posted ?? []), ...posted] } });
    return { posted, failed: keys.slice(-1) };
  }
  if (rec.draft) await logEntry(rec.draft, 'Posted', all ?? keys, why ?? '');
  await store.putPage(nextReady(rec));
  return { posted: keys, failed: [] };
});

resolver.define('closeDraft', async ({ payload, context }) => {
  const { outcome } = payload as { outcome: 'closed' | 'waiting' };
  const rec = await ensurePage(pageOf(payload, context));
  if (outcome === 'closed') {
    if (rec.draft) await logEntry(rec.draft, 'Nobody Told', [], '');
    await store.putPage(nextReady(rec));
  }
  return { ok: true };
});

resolver.define('retryCheck', async ({ payload, context }) => {
  const rec = await ensurePage(pageOf(payload, context));
  const flags = await store.getFlags();
  await wait(1500);
  if (flags.budgetUsed || flags.aiFails) return { ok: false };
  await store.putPage({ ...rec, state: 'review', draft: rec.draft ?? draftFor(rec.title) });
  return { ok: true };
});

// ---- The app page ----

// Docs in This Space: every current page in the space, with the app's state for it.
resolver.define('listDocs', async ({ context }) => {
  const spaceId = String((context.extension as { space?: { id?: string | number } }).space?.id ?? '');
  // ponytail: one request of up to 250 pages; follow the `next` cursor when a space has more.
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces/${spaceId}/pages?limit=250&status=current`);
  if (!res.ok) throw new Error(`Couldn't list the pages: ${res.status}`);
  const { results } = (await res.json()) as { results: { id: string; title: string }[] };
  const states = new Map((await store.allPages()).map((p) => [p.pageId, p.state]));
  const notReq = await store.getNotReq();
  return results
    .map((p) => ({ pageId: String(p.id), title: p.title, state: states.get(String(p.id)) ?? ('writing' as PageState), notReq: notReq.includes(String(p.id)) }))
    .sort((a, b) => a.title.localeCompare(b.title));
});

resolver.define('getSpaceView', async (): Promise<SpaceView> => {
  const flags = await store.getFlags();
  // Pages moved to "Not Requirement Specs" are left out of everything the app has learned.
  const notReq = await store.getNotReq();
  const pages = (await store.allPages()).filter((p) => !notReq.includes(p.pageId));
  const isLearned = (p: store.PageRecord) => p.state !== 'writing' && current(p.learned);
  // Prototype: "Some docs are thin" makes Book appointment look like a doc that names no fields and no purpose.
  const asLearned = (p: store.PageRecord): Learned => {
    const l = p.learned as Learned;
    if (!(flags.thinDocs && p.doc === 'book')) return withPurpose(l, p.doc);
    const tables = [...new Set(l.rows.map((r) => r.entity))];
    const rows = tables.map((e) => {
      const of = l.rows.filter((r) => r.entity === e);
      const letters = (['C', 'R', 'U', 'D'] as const).filter((x) => of.some((r) => r.letters.includes(x)));
      return { entity: e, field: '', letters: [...letters] };
    });
    return { ...l, purpose: '', rows };
  };
  const learned = pages.filter(isLearned).map(asLearned);
  const changeLog = await store.getChangeLog();
  const answers = await store.getAnswers();
  const functions: FnRow[] = pages.map((p) => {
    const l = isLearned(p) ? asLearned(p) : undefined;
    const ticket = l?.ticket ?? null;
    return {
      pageId: p.pageId,
      title: p.title,
      state: p.state,
      learned: !!l,
      ticket,
      purpose: l?.purpose ?? '',
      owner: l ? (p.readyBy ?? BA) : null,
      readyVersion: l ? (p.readyVersion ?? 1) : null,
      people: ticket ? (ticketPeople[ticket] ?? []) : [],
      changes: changeLog.filter((c) => c.outcome === 'Posted' && c.title === p.title).length,
    };
  });
  const matrix = buildMatrix(learned);
  // The AI's questions: on the gaps in the CRUD Check, then on each learned doc; each with what the BA did with it (none yet = New).
  const questions = [...gapQuestionsFor(matrix.gaps), ...pages.filter(isLearned).flatMap((p) => questionsFor(p.pageId, p.title, p.doc))];
  return {
    sampleLoaded: (await store.getSampleLoaded()) || pages.some(isLearned), // ponytail: P6 checks for the real sample pages
    functions,
    matrix,
    changeLog,
    questions: questions.map((q) => ({ ...q, ...answers[q.id], status: answers[q.id]?.status ?? 'New' })),
    budget: await budget(flags),
    flags,
  };
});

resolver.define('loadSampleData', async () => {
  if (await store.getSampleLoaded()) return { already: true };
  await wait(2500);
  await store.setSampleLoaded(true);
  return { already: false };
});

// Docs in This Space: move a page to "Not Requirement Specs", or back.
resolver.define('setNotReq', async ({ payload }) => {
  const { pageId, on } = payload as { pageId: string; on: boolean };
  const ids = (await store.getNotReq()).filter((id) => id !== pageId);
  await store.setNotReq(on ? [...ids, pageId] : ids);
  return { ok: true };
});

// Questions From the AI: a question moves New → Waiting for the Client → Closed, or New → Closed; Move Back makes it New again.
resolver.define('answerQuestion', async ({ payload }) => {
  const { id, action, answer } = payload as { id: string; action: string; answer?: string };
  const all = await store.getAnswers();
  const now = new Date().toISOString();
  if (action === 'Move Back') delete all[id];
  else if (action === 'Ask the Client') all[id] = { status: 'Waiting', askedAt: now };
  else if (action === 'Answered') {
    if (!answer?.trim()) return { ok: false };
    all[id] = { ...all[id], status: 'Answered', answer: answer.trim(), closedAt: now };
  } else if (action === 'Comes in a Later Doc' || action === 'Not Needed') all[id] = { status: action, closedAt: now };
  else return { ok: false };
  await store.setAnswers(all);
  return { ok: true };
});

// ---- Prototype controls (P4 only) ----

resolver.define('setFlags', async ({ payload }) => {
  await store.setFlags((payload as { flags: Flags }).flags);
  return { ok: true };
});

resolver.define('pretendEdit', async ({ payload }) => {
  const { pageId } = payload as { pageId: string };
  const rec = await store.getPage(pageId);
  if (!rec || rec.state === 'writing') return { ok: false };
  const flags = await store.getFlags();
  const state: PageState = flags.budgetUsed ? 'held' : flags.aiFails ? 'failed' : 'review';
  await store.putPage({ ...rec, state, draft: draftFor(rec.title) });
  return { ok: true };
});

resolver.define('resetPage', async ({ payload }) => {
  const rec = await store.getPage((payload as { pageId: string }).pageId);
  if (rec) await store.putPage({ ...rec, state: 'writing', learned: undefined, draft: undefined });
  return { ok: true };
});

resolver.define('resetAll', async () => {
  await store.resetAll();
  return { ok: true };
});

export const handler = resolver.getDefinitions();

// ---- The words under the page title (S-01), read when the page loads ----

export async function bylineProps(payload: Ctx & { context?: Ctx }) {
  const id = contentId(payload) || contentId(payload.context ?? {});
  if (id && (await store.getNotReq()).includes(id)) return { title: `Mise en Place: ${notReqText}`, tooltip: notReqTip };
  const rec = id ? await store.getPage(id) : undefined;
  const state = rec?.state ?? 'writing';
  return { title: `Mise en Place: ${stateText[state]}`, tooltip: stateTip[state] };
}
