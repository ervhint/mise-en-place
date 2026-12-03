// U8 Ask It First: the Rovo agent's one action. It only reads (AC-8.3): what the app learned, the Change Log and the
// questions waiting for the client, for each space (one space is one project, US-25) the person asking can see.
import api, { route } from '@forge/api';
import * as store from './store';
import { stateText } from './types';

type Payload = { space?: string; context?: { confluence?: { spaceId?: string | number } } };
type Space = { id: string | number; key: string; name: string };

// ponytail: every page record is read on each question; fine to a few thousand docs (the action's 5 MB answer is the ceiling).
export async function readProject(payload: Payload) {
  const notReq = await store.getNotReq();
  const pages = (await store.allPages()).filter((p) => p.spaceId && !notReq.includes(p.pageId)).sort((a, b) => a.title.localeCompare(b.title));
  const ids = [...new Set(pages.map((p) => p.spaceId!))];
  if (!ids.length) return { projects: [] };

  // Asked as the person, so Confluence lists only the spaces they can see; the link base comes with it.
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces?ids=${ids.join(',')}&limit=250`);
  if (!res.ok) throw new Error(`Couldn't list the spaces: Confluence answered ${res.status}`);
  const { results, _links } = (await res.json()) as { results: Space[]; _links: { base: string } };
  const wiki = _links.base;
  const site = wiki.replace(/\/wiki$/, '');

  // The space the question names (key or name), else the space the person is in, else every space they can see.
  const named = payload.space?.trim().toLowerCase();
  const here = String(payload.context?.confluence?.spaceId ?? '');
  const pick = (f: (s: Space) => boolean) => results.filter(f);
  let spaces = named ? pick((s) => s.key.toLowerCase() === named || s.name.toLowerCase() === named) : [];
  if (!spaces.length) spaces = pick((s) => String(s.id) === here);
  if (!spaces.length) spaces = results;

  const answers = await store.getAnswers();
  const questions = await store.allQuestions();
  const projects = [];
  for (const s of spaces) {
    const id = String(s.id);
    const mine = pages.filter((p) => p.spaceId === id);
    const learned = mine.filter((p) => p.state !== 'writing' && p.fns?.length);
    projects.push({
      space: s.name,
      spaceKey: s.key,
      docs: learned.map((p) => ({
        title: p.title,
        link: `${wiki}/pages/viewpage.action?pageId=${p.pageId}`,
        state: stateText[p.state],
        readyBy: p.readyBy,
        readyVersion: p.readyVersion,
        functions: p.fns!.map((f) => ({
          name: f.fn,
          purpose: f.purpose,
          tickets: f.tickets.map((key) => ({ key, link: `${site}/browse/${key}` })),
          data: f.rows.map((r) => ({ table: r.entity, field: r.field, otherName: r.alias, letters: r.letters })),
        })),
      })),
      notLearned: mine.filter((p) => !learned.includes(p)).map((p) => p.title),
      changeLog: (await store.getChangeLog(id)).map((c) => ({
        at: c.at,
        doc: c.title,
        versions: `${c.fromVersion} → ${c.toVersion}`,
        headline: c.headline,
        why: c.why,
        decidedBy: c.decidedBy,
        outcome: c.outcome,
        tickets: c.tickets,
      })),
      waitingForClient: questions
        .filter((q) => q.spaceId === id && answers[q.id]?.status === 'Waiting' && !notReq.includes(q.pageId))
        .map((q) => ({ doc: q.table ? `CRUD Check: ${q.table}` : q.doc, question: q.text, askedAt: answers[q.id].askedAt })),
    });
  }
  return { projects };
}
