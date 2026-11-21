// Prototype state in Forge storage (KVS): which pages the app knows, their state, and the prototype switches.
import { kvs } from '@forge/kvs';
import type { Answer, ChangeEntry, DocKey, Draft, Flags, Learned, PageState } from './types';

export type PageRecord = {
  pageId: string;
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

export const getPageIds = async (): Promise<string[]> => (await kvs.get<string[]>('pages')) ?? [];
export const getPage = (pageId: string) => kvs.get<PageRecord>(`page:${pageId}`);
export async function putPage(rec: PageRecord) {
  const ids = await getPageIds();
  if (!ids.includes(rec.pageId)) await kvs.set('pages', [...ids, rec.pageId]);
  await kvs.set(`page:${rec.pageId}`, rec);
}
export async function allPages(): Promise<PageRecord[]> {
  const recs = await Promise.all((await getPageIds()).map(getPage));
  return recs.filter((r): r is PageRecord => !!r);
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
  for (const id of await getPageIds()) await kvs.delete(`page:${id}`);
  await kvs.delete('pages');
  await kvs.delete('flags');
  await kvs.delete('sampleLoaded');
  await kvs.delete('changeLog');
  await kvs.delete('notReq');
  await kvs.delete('answers');
  await kvs.delete('answered'); // the old list, before 3.78
}
