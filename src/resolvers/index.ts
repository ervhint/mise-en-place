// The backend the screens call with invoke(). Real: pages, Learn with the AI (U3), the sample, the change check (U5), posting to Jira (U6).
import Resolver from '@forge/resolver';
import api, { assumeTrustedRoute, getAppContext, route } from '@forge/api';
import { budgetLeft, cap, MODEL_NAME } from '../ai';
import { aiJobs, startCheck } from '../checkEdit';
import { getPageInfo, userName } from '../confluence';
import { noticeEdit } from '../events';
import { buildComment, docOf } from '../comment';
import { addComment, assigneesOf, createSampleProject, listProjects, peopleOn } from '../jira';
import { NEW_JIRA, SAMPLE } from '../sample';
import { loadSample } from '../sampleLoad';
import { addQuestions, closeAnswered, readCost } from '../learnDoc';
import { waitingChanges } from '../changes';
import { buildMatrix } from '../matrix';
import * as store from '../store';
import { notReqText, notReqTip, stateText, stateTip } from '../types';
import type { Draft, FnRow, Learned, PageState, PageView, Person, SpaceView } from '../types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const POST_MS = 15_000; // stop starting new comments after this, so the call ends before Forge's 25 s limit
// A learn job or change check still waiting after this has failed. Longer than the worker's 300 s limit (manifest), so a slow
// but good AI answer is never thrown away while the worker can still finish it (code review, 9 Dec).
const TOO_LONG = 5.5 * 60_000;

type Ctx = { extension?: { content?: { id?: string | number } } };
const contentId = (context: Ctx) => String(context.extension?.content?.id ?? '');
// The page a window works on: the page it is opened on (Forge says which, so it is trusted), or the one the app page names.
// A named page is checked as the person (security review, 9 Dec): they must be able to open it in Confluence, and it must be
// in the space the app page is in. Without this, anyone could have the app read (as the app) or change a page they can't see.
async function pageOf(payload: unknown, context: Ctx) {
  const named = (payload as { pageId?: string } | undefined)?.pageId;
  const here = contentId(context);
  if (!named || named === here) return here;
  const info = await getPageInfo(named);
  const space = spaceOf(context);
  if (!info || (space && info.spaceId !== space)) throw new Error('Not allowed: this page is not in this space, or you cannot open it');
  return named;
}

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

// A change check that never ended (the worker stopped): Couldn't Check the Edit, so Try Again can run it again.
async function endStuckCheck(rec: store.PageRecord): Promise<store.PageRecord> {
  if (rec.state !== 'review' || rec.draft || !rec.checkAt || Date.now() - Date.parse(rec.checkAt) <= TOO_LONG) return rec;
  const failed = { ...rec, state: 'failed' as const };
  await store.putPage(failed);
  return failed;
}

resolver.define('getPageView', async ({ payload, context }): Promise<PageView> => {
  let rec = await endStuckCheck(await ensurePage(await pageOf(payload, context)));
  // The people to tell come from Jira each time the window opens (never stored, so they are never stale), and the reviewer is whoever opened it.
  if (rec.draft) {
    const d = rec.draft;
    const keys = [...new Set([...d.affected, ...d.maybe].flatMap((a) => a.tickets))];
    rec = { ...rec, draft: { ...d, people: await peopleOn(keys).catch(() => []), reviewer: await userName((context as { accountId?: string }).accountId), waiting: await waitingFor(rec.spaceId), docTitles: await titlesOf(rec.spaceId) } };
  }
  return { ...rec, budgetUsed: !(await budgetLeft()) };
});

// Page id → title in a space, so See the Change can name the doc a function comes from (U13).
async function titlesOf(spaceId = '') {
  return Object.fromEntries((await store.allPages()).filter((p) => p.spaceId === spaceId).map((p) => [p.pageId, p.title]));
}

// Yes, Read It: the AI reads the page on the queue (Forge's 25 s limit); the window asks getJob every few seconds.
resolver.define('readPage', async ({ payload, context }) => {
  const rec = await ensurePage(await pageOf(payload, context));
  if (!(await budgetLeft())) return { error: 'budget' };
  await store.putJob(rec.pageId, { status: 'waiting', at: new Date().toISOString() });
  await aiJobs.push({ body: { pageId: rec.pageId } });
  return { waiting: true };
});

// Is This Doc Ready?: the model, about what the reading costs, and this month's budget.
resolver.define('readCost', async ({ payload, context }) => ({ model: MODEL_NAME, cost: await readCost(await pageOf(payload, context)), ...(await budget()) }));

resolver.define('getJob', async ({ payload, context }) => {
  const job = await store.getJob(await pageOf(payload, context));
  if (job?.status === 'waiting' && Date.now() - Date.parse(job.at) > TOO_LONG) return { ...job, status: 'failed', error: 'ai' };
  return job ?? null;
});

// Save What Was Learned: exactly what the BA kept, with the version the AI read, the BA's real name and the date.
resolver.define('saveLearned', async ({ payload, context }) => {
  const rec = await ensurePage(await pageOf(payload, context));
  const job = await store.getJob(rec.pageId);
  const readyVersion = job?.version ?? (await getPageInfo(rec.pageId))?.version?.number;
  const readyBy = await userName((context as { accountId?: string }).accountId);
  const fns = (payload as { fns: Learned[] }).fns;
  await store.putPage({ ...rec, state: 'ready', fns, readyVersion, readyBy, readyAt: new Date().toISOString() });
  // The questions the AI wrote while reading appear in New once the BA saves (AC-4.1).
  await addQuestions(job?.questions, rec);
  await closeAnswered(job?.answered, { pageId: rec.pageId, title: rec.title, version: readyVersion }); // AC-9.3
  await store.deleteJob(rec.pageId);
  return { ok: true };
});

// The questions still waiting for the client in this space, by the doc that asked them (AC-9.2): each ticket's comment names its doc's.
async function waitingFor(spaceId = '') {
  const answers = await store.getAnswers();
  const out: Record<string, string[]> = {};
  for (const q of await store.allQuestions()) if (q.spaceId === spaceId && q.pageId && answers[q.id]?.status === 'Waiting') (out[q.pageId] ??= []).push(q.text);
  return out;
}

// A decided draft (Post or Tell Nobody): the doc is now what the edited version says (AC-5.6, US-13), so the matrix follows it;
// the edited version becomes the ready version, set by whoever decided.
const nextReady = (rec: store.PageRecord, who: string): store.PageRecord => ({
  ...rec,
  state: 'ready',
  fns: rec.draft?.fns.length ? rec.draft.fns : rec.fns,
  draft: undefined,
  edit: undefined,
  checkAt: undefined,
  posted: undefined,
  readyVersion: rec.draft?.page.toVersion ?? rec.readyVersion,
  readyBy: who,
  readyAt: new Date().toISOString(),
});

// A decided draft (Post or Tell Nobody): the Change Log row, the doc's new ready version, and the questions the change
// answered or raised (AC-9.1: they move only now, when the BA decides).
const decide = async (rec: store.PageRecord, who: string, outcome: 'Posted' | 'Nobody Told', tickets: string[], why: string) => {
  const d = rec.draft!;
  await logEntry(rec, who, outcome, tickets, why);
  await store.putPage(nextReady(rec, who));
  await addQuestions(d.questions?.map((text) => ({ text })), { ...rec, title: d.page.title });
  await closeAnswered(d.answered, { pageId: rec.pageId, title: d.page.title, version: d.page.toVersion });
};

// The change log entry for a decided draft (what changed, why, who decided, who was told).
const logEntry = (rec: store.PageRecord, who: string, outcome: 'Posted' | 'Nobody Told', tickets: string[], why: string) => {
  const d = rec.draft!;
  return store.addChange({
    at: new Date().toISOString(),
    spaceId: rec.spaceId ?? '',
    pageId: rec.pageId,
    title: d.page.title,
    fromVersion: d.page.fromVersion,
    toVersion: d.page.toVersion,
    headline: d.headline,
    why,
    decidedBy: who,
    tickets,
    outcome,
  });
};

// Post to N Jira Tickets: one comment on each ticket in `keys` (AC-6.3). A ticket already posted is skipped, so Try Again never posts twice (AC-6.4).
// `told` are the function ids the BA left in the list (AC-6.9); `mentions` the people ticked.
resolver.define('postDraft', async ({ payload, context }) => {
  const { keys, told, mentions, all, why, pageUrl } = payload as { keys: string[]; told: string[]; mentions: Person[]; all: string[]; why: string; pageUrl: string };
  const rec = await ensurePage(await pageOf(payload, context));
  const d = rec.draft;
  if (!d) return { posted: [], failed: keys };
  const who = await userName((context as { accountId?: string }).accountId);
  const draft = { ...d, reviewer: who };
  const waiting = await waitingFor(rec.spaceId);
  const fns = [...d.affected, ...d.maybe].filter((a) => told.includes(a.id));
  const done = d.posted ?? [];
  const todo = keys.filter((k) => !done.includes(k));
  // Five at a time, and each batch is saved at once, so a call Forge cuts off never loses what was already posted (AC-6.4).
  // Past POST_MS the rest are left as failed: the screen answers "Posted on X of N" and Try Again carries on.
  const started = Date.now();
  const posted: string[] = [];
  const failed: string[] = [];
  for (let i = 0; i < todo.length; i += 5) {
    const batch = todo.slice(i, i + 5);
    if (Date.now() - started > POST_MS) {
      failed.push(...batch);
      continue;
    }
    const results = await Promise.all(
      batch.map(async (key) => {
        const a = fns.find((f) => f.tickets.includes(key));
        if (!a) return { key, ok: false };
        const body = buildComment({ draft, a, others: fns.filter((f) => f.id !== a.id), why, mentions: mentions.filter((p) => p.tickets.includes(key)), pageUrl, waiting: waiting[docOf(a)] });
        try {
          await addComment(key, body);
          return { key, ok: true };
        } catch (e) {
          console.error('Posting a comment failed', e);
          return { key, ok: false };
        }
      }),
    );
    posted.push(...results.filter((r) => r.ok).map((r) => r.key));
    failed.push(...results.filter((r) => !r.ok).map((r) => r.key));
    await store.putPage({ ...rec, draft: { ...d, posted: [...done, ...posted] } });
  }
  if (failed.length) return { posted, failed };
  await decide(rec, who, 'Posted', all, why);
  return { posted, failed };
});

resolver.define('closeDraft', async ({ payload, context }) => {
  const { outcome } = payload as { outcome: 'closed' | 'waiting' };
  const rec = await ensurePage(await pageOf(payload, context));
  if (outcome === 'closed' && rec.draft) {
    const who = await userName((context as { accountId?: string }).accountId);
    await decide(rec, who, 'Nobody Told', [], '');
  }
  return { ok: true };
});

// Try Again on Couldn't Check the Edit: the same edit goes back on the queue (or is held, when the budget is used up).
resolver.define('retryCheck', async ({ payload, context }) => {
  const rec = await ensurePage(await pageOf(payload, context));
  if (!rec.edit) return { ok: false };
  return { ok: (await startCheck(rec, rec.edit)).state === 'review' };
});

// ---- The app page ----

const spaceOf = (context: { extension?: unknown }) => String((context.extension as { space?: { id?: string | number } } | undefined)?.space?.id ?? '');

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
  const pages = (await Promise.all((await store.allPages()).filter((p) => p.spaceId === spaceId && !notReq.includes(p.pageId)).map(endStuckCheck)))
    .sort((a, b) => a.title.localeCompare(b.title));
  const learned = pages.filter(isLearned).flatMap((p) => p.fns!.map((f) => ({ ...f, id: `${p.pageId}/${f.fn}` })));
  const changeLog = await store.getChangeLog(spaceId);
  // Who is assigned to each ticket now (Traceability); a Jira hiccup leaves the column empty, never the whole page.
  const assignee = await assigneesOf([...new Set(learned.flatMap((f) => f.tickets))]).catch(() => ({}) as Record<string, string>);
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
    people: (f?.tickets ?? []).flatMap((t) => (assignee[t] ? [`${assignee[t]} (Assignee)`] : [])),
    changes: changeLog.filter((c) => c.outcome === 'Posted' && c.pageId === p.pageId).length, // by page: a renamed doc keeps its count
  });
  const functions = pages.flatMap((p) => (isLearned(p) ? p.fns!.map((f) => row(p, f)) : [row(p)]));
  const matrix = buildMatrix(learned);
  // This space's questions the AI wrote (US-25), each with what the BA did with it (none yet = New).
  const answers = await store.getAnswers();
  const questions = (await store.allQuestions())
    .filter((q) => q.spaceId === spaceId && !notReq.includes(q.pageId))
    .sort((a, b) => a.at.localeCompare(b.at));
  const sample = await store.getSample(spaceId);
  return {
    changes: waitingChanges(pages),
    sampleLoaded: !!sample?.done,
    sawComment: !!sample?.sawComment,
    functions,
    matrix,
    changeLog,
    questions: questions.map((q) => ({ ...q, ...answers[q.id], status: answers[q.id]?.status ?? 'New' })),
    budget: await budget(),
    usage: await usageOf(spaceId),
  };
});

// U14: this space's AI jobs, newest first; this month's totals add up to the top line (AC-14.3).
async function usageOf(spaceId: string): Promise<SpaceView['usage']> {
  const all = await store.allUsage();
  const month = store.thisMonth();
  const sum = (rows: typeof all) => rows.filter((u) => u.at.startsWith(month)).reduce((n, u) => n + u.usd, 0);
  const space = sum(all.filter((u) => u.spaceId === spaceId));
  const other = sum(all.filter((u) => u.spaceId !== spaceId));
  return {
    rows: all.filter((u) => u.spaceId === spaceId).sort((a, b) => b.at.localeCompare(a.at)),
    space,
    other,
    earlier: Math.max(0, (await store.getSpend()) - space - other),
  };
}

// Get Started step 1: the Jira projects the person can create tickets in.
// If it fails, the usual cause is that the app isn't installed on Jira yet (the install link's Jira half can fail, 8 Dec):
// the screen says so; the real error goes to the logs.
resolver.define('listJiraProjects', async () => {
  try {
    return await listProjects();
  } catch (e) {
    console.error("Couldn't list the Jira spaces", e);
    throw e;
  }
});

// Get Started step 1: makes what is missing (pages here, tickets in the picked project). Nothing is learned.
resolver.define('loadSampleData', async ({ payload, context }) => {
  const spaceId = spaceOf(context);
  const { project } = payload as { project: string };
  const accountId = (context as { accountId?: string }).accountId;
  const saved = await store.getSample(spaceId);
  let key = project;
  if (project === NEW_JIRA) {
    if (saved?.made) key = saved.project; // this space made one already: use it again
    else {
      try {
        key = await createSampleProject(accountId ?? '');
      } catch (e) {
        console.error("Couldn't create the Jira space", e); // e.g. the person isn't a Jira admin
        return { noNewSpace: true };
      }
    }
  }
  const made = project === NEW_JIRA || (saved?.project === key && saved.made);
  const items = saved?.project === key ? saved.items : {}; // tickets made in another project don't count here
  const result = await loadSample({ spaceId, projectKey: key, accountId }, SAMPLE, items);
  await store.putSample(spaceId, { project: key, items, done: result.left === 0, made });
  return result;
});

// Get Started step 5: its Open in Jira button was clicked (the app can't see the Jira tab), kept with the sample.
resolver.define('sawComment', async ({ context }) => {
  const spaceId = spaceOf(context);
  const sample = await store.getSample(spaceId);
  if (sample) await store.putSample(spaceId, { ...sample, sawComment: true });
});

// Docs in This Space: move a page to "Not Requirement Specs", or back.
resolver.define('setNotReq', async ({ payload, context }) => {
  const { on } = payload as { pageId: string; on: boolean };
  const pageId = await pageOf(payload, context);
  const ids = (await store.getNotReq()).filter((id) => id !== pageId);
  await store.setNotReq(on ? [...ids, pageId] : ids);
  return { ok: true };
});

// Questions From the AI: a question moves New → Waiting for the Client (or To Write in the Doc) → Closed, or New → Closed; Move Back makes it New again.
resolver.define('answerQuestion', async ({ payload, context }) => {
  const { id, action, answer } = payload as { id: string; action: string; answer?: string };
  if ((await store.getQuestion(id))?.spaceId !== spaceOf(context)) return { ok: false }; // only this space's questions (security review, 9 Dec)
  const now = new Date().toISOString();
  if (action === 'Move Back') await store.deleteAnswer(id);
  else if (action === 'Ask the Client') await store.putAnswer(id, { status: 'Waiting', askedAt: now });
  else if (action === 'Known, Not Written Yet') await store.putAnswer(id, { status: 'To Write', askedAt: now });
  else if (action === 'Answered') {
    if (!answer?.trim()) return { ok: false };
    await store.putAnswer(id, { ...(await store.getAnswer(id)), status: 'Answered', answer: answer.trim(), closedAt: now });
  } else if (action === 'Comes in a Later Doc' || action === 'Not Needed') await store.putAnswer(id, { status: action, closedAt: now });
  else return { ok: false };
  return { ok: true };
});

// ---- Development only (§6 Q13): Reset Everything, for tests and the demo video. A judge's site runs production, where it does nothing. ----

resolver.define('resetAll', async () => {
  if (getAppContext().environmentType !== 'DEVELOPMENT') return { ok: false };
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
