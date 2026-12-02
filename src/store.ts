// Prototype state in Forge storage (KVS): which pages the app knows, their state, and the prototype switches.
import { kvs, WhereConditions } from '@forge/kvs';
import type { Answer, ChangeEntry, DocKey, Draft, Flags, Learned, PageState } from './types';

export type PageRecord = {
  pageId: string;
  spaceId?: string; // one space is one project (US-25); missing on records saved before U1
  title: string;
  doc: DocKey;
  state: PageState;
  learned?: Learned;
  draft?: Draft;
  readyVersion?: number;
  readyBy?: string;
  readyAt?: string;
};

const noFlags: Flags = { budgetUsed: false, aiFails: false, nothingFound: false, postFails: false, thinDocs: false };

export const getFlags = async (): Promise<Flags> => ({ ...noFlags, ...((await kvs.get<Flags>('flags')) ?? {}) });
export const setFlags = (f: Flags) => kvs.set('flags', f);

export const getPage = (pageId: string) => kvs.get<PageRecord>(`page:${pageId}`);
export const putPage = (rec: PageRecord) => kvs.set(`page:${rec.pageId}`, rec);
// Every page record, read by key prefix so the list can grow with the project (N-9).
export async function allPages(): Promise<PageRecord[]> {
  const out: PageRecord[] = [];
  let cursor: string | undefined;
  do {
    const q = kvs.query().where('key', WhereConditions.beginsWith('page:')).limit(100);
    const { results, nextCursor } = await (cursor ? q.cursor(cursor) : q).getMany<PageRecord>();
    out.push(...results.map((r) => r.value));
    cursor = nextCursor;
  } while (cursor);
  return out;
}

export const getSampleLoaded = async () => (await kvs.get<boolean>('sampleLoaded')) ?? false;
export const setSampleLoaded = (v: boolean) => kvs.set('sampleLoaded', v);

export const getChangeLog = async (): Promise<ChangeEntry[]> => (await kvs.get<ChangeEntry[]>('changeLog')) ?? [];
export const addChange = async (e: ChangeEntry) => kvs.set('changeLog', [e, ...(await getChangeLog())]);

// Pages the BA moved to "Not Requirement Specs", and what the BA did with each AI question (by question id).
export const getNotReq = async () => (await kvs.get<string[]>('notReq')) ?? [];
export const setNotReq = (ids: string[]) => kvs.set('notReq', ids);
export const getAnswers = async () => (await kvs.get<Record<string, Answer>>('answers')) ?? {};
export const setAnswers = (a: Record<string, Answer>) => kvs.set('answers', a);

export async function resetAll() {
  for (const p of await allPages()) await kvs.delete(`page:${p.pageId}`);
  await kvs.delete('pages'); // the old id list, before U1
  await kvs.delete('flags');
  await kvs.delete('sampleLoaded');
  await kvs.delete('changeLog');
  await kvs.delete('notReq');
  await kvs.delete('answers');
  await kvs.delete('answered'); // the old list, before 3.78
}
