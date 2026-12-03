// The backend the screens call with invoke(). Real: pages, Learn with the AI (U3), the sample, the change check (U5). Still mock: posting.
import Resolver from '@forge/resolver';
import api, { assumeTrustedRoute, route } from '@forge/api';
import { budgetLeft, cap, MODEL_NAME } from '../ai';
import { aiJobs, startCheck } from '../checkEdit';
import { getPageInfo, userName } from '../confluence';
import { noticeEdit } from '../events';
import { listProjects } from '../jira';
import { SAMPLE } from '../sample';
import { loadSample } from '../sampleLoad';
import { readCost } from '../learnDoc';
import { buildMatrix } from '../matrix';
import { ticketPeople } from '../mock';
import * as store from '../store';
import { notReqText, notReqTip, stateText, stateTip } from '../types';
import type { Draft, Flags, FnRow, Learned, PageState, PageView, SpaceView } from '../types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const TOO_LONG = 4 * 60_000; // a learn job or change check still waiting after this has failed (a job must end within 3 minutes, N-2)

type Ctx = { extension?: { content?: { id?: string | number } } };
const contentId = (context: Ctx) => String(context.extension?.content?.id ?? '');
// The page a window works on: the one it names (from the app page), else the page it's on.
const pageOf = (payload: unknown, context: Ctx) => (payload as { pageId?: string } | undefined)?.pageId || contentId(context);

// Records saved before U3 hold the prototype's made-up functions (no `fns`): they count as not learned yet.
const isLearned = (p: store.PageRecord) => p.state !== 'writing' && !!p.fns?.length;

// Finds or creates the app's record for a page.
async function ensurePage(pageId: string) {
  const found = await store.getPage(pageId);
  if (found && found.state !== 'writing' && !isLearned(found)) {
    const fresh: store.PageRecord = { pageId, spaceId: found.spaceId, title: found.title, state: 'writing' };
    await store.putPage(fresh);
    return fresh;
  }
  if (found) return found;
  const info = await getPageInfo(pageId);
  const rec: store.PageRecord = { pageId, spaceId: info?.spaceId, title: info?.title ?? 'This page', state: 'writing' };
  await store.putPage(rec);
  return rec;
}

const budget = async () => ({ used: Math.round((await store.getSpend()) * 100) / 100, cap: cap() });

const resolver = new Resolver();

// ---- The item under the page title and its window ----

resolver.define('getPageView', async ({ payload, context }): Promise<PageView> => {
  let rec = await ensurePage(pageOf(payload, context));
  // A change check that never ended (the worker stopped): Couldn't Check the Edit, so Try Again can run it again.
  if (rec.state === 'review' && !rec.draft && rec.checkAt && Date.now() - Date.parse(rec.checkAt) > TOO_LONG) {
    rec = { ...rec, state: 'failed' };
    await store.putPage(rec);
  }
  return { ...rec, flags: await store.getFlags(), budgetUsed: !(await budgetLeft()) };
});

// Yes, Read It: the AI reads the page on the queue (Forge's 25 s limit); the window asks getJob every few seconds.
resolver.define('readPage', async ({ payload, context }) => {
  const rec = await ensurePage(pageOf(payload, context));
  if (!(await budgetLeft())) return { error: 'budget' };
  await store.putJob(rec.pageId, { status: 'waiting', at: new Date().toISOString() });
  await aiJobs.push({ body: { pageId: rec.pageId } });
  return { waiting: true };
});

// Is This Doc Ready?: the model, about what the reading costs, and this month's budget.
resolver.define('readCost', async ({ payload, context }) => ({ model: MODEL_NAME, cost: await readCost(pageOf(payload, context)), ...(await budget()) }));

resolver.define('getJob', async ({ payload, context }) => {
  const job = await store.getJob(pageOf(payload, context));
  if (job?.status === 'waiting' && Date.now() - Date.parse(job.at) > TOO_LONG) return { ...job, status: 'failed', error: 'ai' };
  return job ?? null;
});

// Save What Was Learned: exactly what the BA kept, with the version the AI read, the BA's real name and the date.
resolver.define('saveLearned', async ({ payload, context }) => {
  const rec = await ensurePage(pageOf(payload, context));
  const job = await store.getJob(rec.pageId);
  const readyVersion = job?.version ?? (await getPageInfo(rec.pageId))?.version?.number;
  const readyBy = await userName((context as { accountId?: string }).accountId);
  const fns = (payload as { fns: Learned[] }).fns;
  await store.putPage({ ...rec, state: 'ready', fns, readyVersion, readyBy, readyAt: new Date().toISOString() });
  // The questions the AI wrote while reading appear in New once the BA saves (AC-4.1); each under its own key (N-9).
  for (const q of job?.questions ?? []) {
    const gap = !!q.table;
    await store.putQuestion({ ...q, id: crypto.randomUUID(), spaceId: rec.spaceId ?? '', pageId: gap ? '' : rec.pageId, doc: gap ? 'CRUD Check' : rec.title, at: new Date().toISOString() });
  }
  await store.deleteJob(rec.pageId);
  return { ok: true };
});

// A decided draft: the edited version becomes the ready version, set by whoever decided.
const nextReady = (rec: store.PageRecord): store.PageRecord => ({
  ...rec,
  state: 'ready',
  draft: undefined,
  edit: undefined,
  checkAt: undefined,
  posted: undefined,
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

// Try Again on Couldn't Check the Edit: the same edit goes back on the queue (or is held, when the budget is used up).
resolver.define('retryCheck', async ({ payload, context }) => {
  const rec = await ensurePage(pageOf(payload, context));
  if (!rec.edit) return { ok: false };
  return { ok: (await startCheck(rec, rec.edit)).state === 'review' };
});

// ---- The app page ----

const spaceOf = (context: { extension?: unknown }) => String((context.extension as { space?: { id?: string | number } }).space?.id ?? '');

// Docs in This Space: every current page in the space (all of them: follows Confluence's `next` link), with the app's state for it.
// A ready page whose newest version is past the ready one is an edit whose event never came (N-5): it is noticed here.
resolver.define('listDocs', async ({ context }) => {
  const spaceId = spaceOf(context);
  type P = { id: string; title: string; version?: { number: number; createdAt: string; authorId?: string } };
  const pages: P[] = [];
  let res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces/${spaceId}/pages?limit=250&status=current`);
  for (;;) {
    if (!res.ok) throw new Error(`Couldn't list the pages: ${res.status}`);
    const body = (await res.json()) as { results: P[]; _links?: { next?: string } };
    pages.push(...body.results);
    if (!body._links?.next) break;
    res = await api.asUser().requestConfluence(assumeTrustedRoute(body._links.next));
  }
  const records = new Map((await store.allPages()).map((p) => [p.pageId, p]));
  const notReq = await store.getNotReq();
  const states = new Map<string, PageState>();
  for (const p of pages) {
    let rec = records.get(String(p.id));
    if (!rec) continue;
    if (!rec.spaceId) rec = { ...rec, spaceId }; // a record saved before U1: this list shows it is in this space
    if (!notReq.includes(rec.pageId) && p.version) rec = await noticeEdit(rec, p.version);
    if (rec !== records.get(rec.pageId)) await store.putPage(rec);
    states.set(rec.pageId, rec.state);
  }
  return pages
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((p) => ({ pageId: String(p.id), title: p.title, state: states.get(String(p.id)) ?? ('writing' as PageState), notReq: notReq.includes(String(p.id)) }));
});

resolver.define('getSpaceView', async ({ context }): Promise<SpaceView> => {
  const spaceId = spaceOf(context);
  // Pages moved to "Not Requirement Specs" are left out of everything the app has learned.
  const notReq = await store.getNotReq();
  // One space is one project (US-25). Docs A to Z by title, each doc's functions in the doc's own order.
  const pages = (await store.allPages())
    .filter((p) => p.spaceId === spaceId && !notReq.includes(p.pageId))
    .sort((a, b) => a.title.localeCompare(b.title));
  const learned = pages.filter(isLearned).flatMap((p) => p.fns!.map((f) => ({ ...f, id: `${p.pageId}/${f.fn}` })));
  const changeLog = await store.getChangeLog();
  const row = (p: store.PageRecord, f?: Learned): FnRow => ({
    id: f ? `${p.pageId}/${f.fn}` : p.pageId,
    pageId: p.pageId,
    title: p.title,
    fn: f?.fn ?? null,
    state: p.state,
    learned: !!f,
    tickets: f?.tickets ?? [],
    purpose: f?.purpose ?? '',
    owner: f ? (p.readyBy ?? null) : null,
    readyVersion: f ? (p.readyVersion ?? null) : null,
    people: (f?.tickets ?? []).flatMap((t) => ticketPeople[t] ?? []),
    changes: changeLog.filter((c) => c.outcome === 'Posted' && c.title === p.title).length,
  });
  const functions = pages.flatMap((p) => (isLearned(p) ? p.fns!.map((f) => row(p, f)) : [row(p)]));
  const matrix = buildMatrix(learned);
  // This space's questions the AI wrote (US-25), each with what the BA did with it (none yet = New).
  const answers = await store.getAnswers();
  const questions = (await store.allQuestions())
    .filter((q) => q.spaceId === spaceId && !notReq.includes(q.pageId))
    .sort((a, b) => a.at.localeCompare(b.at));
  return {
    sampleLoaded: !!(await store.getSample(spaceId))?.done,
    functions,
    matrix,
    changeLog,
    questions: questions.map((q) => ({ ...q, ...answers[q.id], status: answers[q.id]?.status ?? 'New' })),
    budget: await budget(),
    flags: await store.getFlags(),
  };
});

// Get Started step 1: the Jira projects the person can create tickets in.
resolver.define('listJiraProjects', () => listProjects());

// Get Started step 1: makes what is missing (pages here, tickets in the picked project). Nothing is learned.
resolver.define('loadSampleData', async ({ payload, context }) => {
  const spaceId = spaceOf(context);
  const { project } = payload as { project: string };
  const saved = await store.getSample(spaceId);
  const items = saved?.project === project ? saved.items : {}; // tickets made in another project don't count here
  const result = await loadSample({ spaceId, projectKey: project, accountId: (context as { accountId?: string }).accountId }, SAMPLE, items);
  await store.putSample(spaceId, { project, items, done: result.left === 0 });
  return result;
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
  const now = new Date().toISOString();
  if (action === 'Move Back') await store.deleteAnswer(id);
  else if (action === 'Ask the Client') await store.putAnswer(id, { status: 'Waiting', askedAt: now });
  else if (action === 'Answered') {
    if (!answer?.trim()) return { ok: false };
    await store.putAnswer(id, { ...(await store.getAnswer(id)), status: 'Answered', answer: answer.trim(), closedAt: now });
  } else if (action === 'Comes in a Later Doc' || action === 'Not Needed') await store.putAnswer(id, { status: action, closedAt: now });
  else return { ok: false };
  return { ok: true };
});

// ---- Prototype controls (P4 only) ----

resolver.define('setFlags', async ({ payload }) => {
  await store.setFlags((payload as { flags: Flags }).flags);
  return { ok: true };
});

resolver.define('resetPage', async ({ payload }) => {
  const rec = await store.getPage((payload as { pageId: string }).pageId);
  if (rec) await store.putPage({ ...rec, state: 'writing', fns: undefined, draft: undefined });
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
