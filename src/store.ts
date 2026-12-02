// The only file that reads or writes Forge storage (KVS): pages, AI jobs, AI spend, the sample, and the prototype keys still left.
import { kvs, WhereConditions } from '@forge/kvs';
import type { Known } from './sampleLoad';
import type { Answer, ChangeEntry, Draft, Flags, Learned, PageState, Question } from './types';

export type PageRecord = {
  pageId: string;
  spaceId?: string; // one space is one project (US-25); missing on records saved before U1
  title: string;
  state: PageState;
  fns?: Learned[]; // what the BA saved from the AI's reading; missing on records saved before U3 (they count as not learned)
  edit?: Draft['page']; // the edit being checked (U5): ready version → newest; the draft is the check's result for it
  checkAt?: string; // when the check of `edit` was put on the queue
  posted?: string[]; // tickets a partial post already reached, kept while a newer edit is checked (never posted twice)
  draft?: Draft;
  readyVersion?: number;
  readyBy?: string;
  readyAt?: string;
};

const noFlags: Flags = { postFails: false };

export const getFlags = async (): Promise<Flags> => ({ ...noFlags, ...((await kvs.get<Flags>('flags')) ?? {}) });
export const setFlags = (f: Flags) => kvs.set('flags', f);

export const getPage = (pageId: string) => kvs.get<PageRecord>(`page:${pageId}`);
export const putPage = (rec: PageRecord) => kvs.set(`page:${rec.pageId}`, rec);
// Every page record, read by key prefix so the list can grow with the project (N-9).
async function byPrefix<T>(prefix: string): Promise<{ key: string; value: T }[]> {
  const out: { key: string; value: T }[] = [];
  let cursor: string | undefined;
  do {
    const q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
    const { results, nextCursor } = await (cursor ? q.cursor(cursor) : q).getMany<T>();
    out.push(...results.map((r) => ({ key: r.key, value: r.value })));
    cursor = nextCursor;
  } while (cursor);
  return out;
}
export const allPages = async () => (await byPrefix<PageRecord>('page:')).map((r) => r.value);

// One AI job per page (U3: learn): waiting on the queue, done with what the AI found, or failed (budget / ai / none).
export type NewQuestion = Pick<Question, 'text' | 'table' | 'letter'>;
export type Job = { status: 'waiting' | 'done' | 'failed'; at: string; error?: 'budget' | 'ai' | 'none'; fns?: Learned[]; questions?: NewQuestion[]; version?: number };
export const getJob = (pageId: string) => kvs.get<Job>(`job:${pageId}`);
export const putJob = (pageId: string, job: Job) => kvs.set(`job:${pageId}`, job);
export const deleteJob = (pageId: string) => kvs.delete(`job:${pageId}`);

// Dollars spent on Forge LLM on this site in one month ("2026-12"). Only the AI budget is per site, not per space.
export const thisMonth = () => new Date().toISOString().slice(0, 7);
export const getSpend = async (month = thisMonth()) => (await kvs.get<number>(`spend:${month}`)) ?? 0;
// ponytail: read-then-write, so two AI calls ending at the same moment can lose one cost; fine at one BA's pace.
export const addSpend = async (usd: number) => kvs.set(`spend:${thisMonth()}`, (await getSpend()) + usd);

// What Load Sample Data made in a space: the Jira project picked, the tickets and pages made (by page title), and whether it is all there.
export type SampleRecord = { project: string; items: Known; done: boolean };
export const getSample = (spaceId: string) => kvs.get<SampleRecord>(`sample:${spaceId}`);
export const putSample = (spaceId: string, rec: SampleRecord) => kvs.set(`sample:${spaceId}`, rec);

export const getChangeLog = async (): Promise<ChangeEntry[]> => (await kvs.get<ChangeEntry[]>('changeLog')) ?? [];
export const addChange = async (e: ChangeEntry) => kvs.set('changeLog', [e, ...(await getChangeLog())]);

// Pages the BA moved to "Not Requirement Specs", and what the BA did with each AI question (by question id).
export const getNotReq = async () => (await kvs.get<string[]>('notReq')) ?? [];
export const setNotReq = (ids: string[]) => kvs.set('notReq', ids);

// U4: one key per question and one per answer (N-9), so a project can hold 1,000 of each.
export const putQuestion = (q: Question) => kvs.set(`question:${q.id}`, q);
export const allQuestions = async () => (await byPrefix<Question>('question:')).map((r) => r.value);
export const getAnswers = async () => Object.fromEntries((await byPrefix<Answer>('answer:')).map((r) => [r.key.slice('answer:'.length), r.value]));
export const getAnswer = (id: string) => kvs.get<Answer>(`answer:${id}`);
export const putAnswer = (id: string, a: Answer) => kvs.set(`answer:${id}`, a);
export const deleteAnswer = (id: string) => kvs.delete(`answer:${id}`);

export async function resetAll() {
  for (const p of await allPages()) await kvs.delete(`page:${p.pageId}`);
  for (const { key } of await byPrefix('job:')) await kvs.delete(key);
  await kvs.delete('pages'); // the old id list, before U1
  await kvs.delete('flags');
  for (const { key } of await byPrefix('sample:')) await kvs.delete(key);
  await kvs.delete('sampleLoaded'); // the old flag, before U2
  await kvs.delete('changeLog');
  await kvs.delete('notReq');
  for (const prefix of ['question:', 'answer:']) for (const { key } of await byPrefix(prefix)) await kvs.delete(key);
  await kvs.delete('answers'); // the old single keys, before U4
  await kvs.delete('answered');
}
