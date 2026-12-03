// U5: checks an edit to a ready doc with the AI, on the queue (Forge's 25 s limit). Two AI calls (PLAN U5 "How it works"):
// (1) the ready version and the newest → what changed, and what the doc says now;
// (2) the functions this space's matrix says use the changed data → a line and a check for each, plus Maybe Affected.
import { Queue } from '@forge/events';
import { askAI, budgetLeft, BudgetUsedUp } from './ai';
import { getPageBody, ticketsIn } from './confluence';
import { answered, ANSWER_RULE, args, clean, notAskedBefore, keepAnswered, LETTERS, projectMemory, questionMemory, saveFunctions } from './learnDoc';
import type { AiFn } from './learnDoc';
import * as store from './store';
import type { Affected, Detail, Draft, Learned, Row } from './types';

export const aiJobs = new Queue({ key: 'ai-jobs' });

const KINDS: Detail['kind'][] = ['Changed', 'Added', 'Removed'];

// The first call's tool: what changed, field by field, and every function the doc describes now.
const saveChange = {
  type: 'function' as const,
  function: {
    name: 'save_change',
    description: 'Save what the edit changed in meaning, and every function the doc describes after the edit.',
    parameters: {
      type: 'object',
      properties: {
        headline: { type: 'string', description: 'One short sentence: what changed, for the team' },
        changes: {
          type: 'array',
          description: 'One row per changed thing about one field. Empty when the edit changes nothing in meaning (wording, spelling, layout)',
          items: {
            type: 'object',
            properties: {
              table: { type: 'string', description: 'The table, using the name already known in this project when it is the same thing' },
              field: { type: 'string', description: 'The field, using the known name when it is the same field. Empty when the change is about the whole table' },
              item: { type: 'string', description: 'What about it changed, in a few words (for example "Required", "Maximum length", "Who can edit"). Empty when the whole field is added or removed' },
              before: { type: 'string', description: 'What the old version says. Empty when added' },
              after: { type: 'string', description: 'What the new version says. Empty when removed' },
              kind: { type: 'string', enum: KINDS },
            },
            required: ['table', 'field', 'item', 'before', 'after', 'kind'],
          },
        },
        functions: saveFunctions.function.parameters.properties.functions,
        answered,
        questions: { type: 'array', items: { type: 'string' }, description: 'New questions the change raises that a business analyst would ask the client. Never one already asked. Empty when none' },
      },
      required: ['headline', 'changes', 'functions'],
    },
  },
};

const CHANGE_SYSTEM = `You are the business analyst of this project. One of its requirement docs was edited. You get the ready version and the new version.
List every change in meaning, one row per changed thing about one field, naming its table and field. Use the known names from the project memory when it is the same table or field. Wording, spelling or layout changes that don't change meaning are not changes.
Then give every function the doc describes in the new version, with the data each one creates (C), reads (R), updates (U) or deletes (D), as you would when learning the doc. Keep the function names learned from the ready version when it is the same function.
${ANSWER_RULE}
Also write the new questions the change raises, as a business analyst would ask the client. Never ask again a question in "Open questions" or "Already asked and closed". Ask nothing when nothing new is open.
Answer with the save_change tool.`;

// The second call's tool: the AI's line and check for each sure function, and its guesses.
const saveImpact = {
  type: 'function' as const,
  function: {
    name: 'save_impact',
    description: 'Save what the change may mean for each affected function, and the functions that may be affected too.',
    parameters: {
      type: 'object',
      properties: {
        affected: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'The function id, exactly as listed in "Affected"' },
              line: { type: 'string', description: 'One sentence: what the change may mean for this function' },
              check: { type: 'string', description: 'What its team should test or look at again' },
            },
            required: ['id', 'line', 'check'],
          },
        },
        maybe: {
          type: 'array',
          description: 'Other known functions the change may still touch, though they do not use the changed data. Empty when none',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'The function id, exactly as listed in "Other functions"' },
              howItRelates: { type: 'string', description: 'A few words: how it relates to the change' },
              line: { type: 'string' },
              check: { type: 'string' },
            },
            required: ['id', 'howItRelates', 'line', 'check'],
          },
        },
      },
      required: ['affected', 'maybe'],
    },
  },
};

const IMPACT_SYSTEM = `You are the business analyst of this project. A requirement doc changed. The project's CRUD matrix found the functions that use the changed data ("Affected").
For each of them, write what the change may mean for it and what its team should check, knowing the whole project.
Then list, from "Other functions" only, the ones the change may still touch, with how each relates. List none when none.
Answer with the save_impact tool.`;

const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();
const uses = (r: Row, c: { table: string; field: string }) =>
  same(r.entity, c.table) && (!c.field || !r.field || same(r.field, c.field) || same(r.alias, c.field));

// The matrix lookup (§1 rule 3): every learned function that uses a changed field, by its name, by another name its doc
// gives it, or by the whole table; with every letter it has on that data (Shapes S5).
export function lookup(learned: (Learned & { id: string })[], changes: { table: string; field: string }[]): Omit<Affected, 'line' | 'check'>[] {
  return learned.flatMap((f) => {
    const rows = f.rows.filter((r) => changes.some((c) => uses(r, c)));
    if (!rows.length) return [];
    const alias = rows.find((r) => r.alias)?.alias;
    return [{
      id: f.id,
      fn: f.fn,
      tickets: f.tickets,
      letters: LETTERS.filter((l) => rows.some((r) => r.letters.includes(l))),
      data: [...new Set(rows.map((r) => r.field || r.entity))].join(', '),
      ...(alias ? { alias } : {}),
    }];
  });
}

const text = (s: unknown) => (typeof s === 'string' ? s.trim() : '');

// Puts an edit on the queue to be checked, or holds it when the AI budget is used up. The old draft goes (US-16).
export async function startCheck(rec: store.PageRecord, edit: Draft['page']): Promise<store.PageRecord> {
  const go = await budgetLeft();
  const posted = rec.draft?.posted ?? rec.posted;
  const next: store.PageRecord = { ...rec, state: go ? 'review' : 'held', edit, draft: undefined, checkAt: new Date().toISOString(), ...(posted ? { posted } : {}) };
  await store.putPage(next);
  if (go) await aiJobs.push({ body: { pageId: rec.pageId, kind: 'change' } });
  return next;
}

async function draftFor(rec: store.PageRecord, edit: Draft['page']): Promise<Draft> {
  const [before, after] = await Promise.all([getPageBody(rec.pageId, edit.fromVersion), getPageBody(rec.pageId, edit.toVersion)]);
  const spaceId = rec.spaceId ?? after.spaceId;
  const memory = await projectMemory(spaceId, rec.pageId);
  const { earlier, open, prompt } = await questionMemory(spaceId);
  const res = await askAI({
    messages: [
      { role: 'system', content: CHANGE_SYSTEM },
      {
        role: 'user',
        content: `Project memory:\n${JSON.stringify(memory)}\n\n${prompt}\n\nFunctions learned from the ready version: ${JSON.stringify(rec.fns ?? [])}\n\nJira keys on the new version: ${ticketsIn(after.body).join(', ') || 'none'}\n\nThe doc "${after.title}", ready version ${edit.fromVersion} (Confluence storage format):\n${before.body}\n\nThe new version ${edit.toVersion}:\n${after.body}`,
      },
    ],
    tools: [saveChange],
    tool_choice: { type: 'function', function: { name: 'save_change' } },
    max_completion_tokens: 16000,
  });
  const found = (args(res) ?? {}) as { headline?: string; changes?: Partial<Record<keyof Detail, string>>[]; functions?: AiFn[]; answered?: unknown; questions?: unknown };
  const details: Detail[] = (found.changes ?? [])
    .map((c) => ({ table: text(c.table), field: text(c.field), item: text(c.item), before: text(c.before), after: text(c.after), kind: c.kind as Detail['kind'] }))
    .filter((c) => c.table && KINDS.includes(c.kind));
  const cleaned = clean(found.functions ?? [], ticketsIn(after.body));
  const fns = cleaned.length ? cleaned : (rec.fns ?? []);
  const draft: Draft = { page: edit, headline: text(found.headline), change: { details }, fns, affected: [], maybe: [], people: [], reviewer: rec.readyBy ?? '', answered: keepAnswered(found.answered, open), questions: notAskedBefore(found.questions, earlier) };
  if (!details.length) return draft; // nothing changed in meaning: nobody is affected

  // This space's learned docs, A to Z by title, with this doc as it is now (US-25; Not Requirement Specs left out).
  const notReq = await store.getNotReq();
  const learned = [...(await store.allPages()).filter((p) => p.spaceId === spaceId && p.pageId !== rec.pageId && !notReq.includes(p.pageId) && p.state !== 'writing' && p.fns?.length), { ...rec, fns }]
    .sort((a, b) => a.title.localeCompare(b.title))
    .flatMap((p) => p.fns!.map((f) => ({ ...f, id: `${p.pageId}/${f.fn}` })));
  const sure = lookup(learned, details);
  const others = learned.filter((f) => !sure.some((s) => s.id === f.id));
  const res2 = await askAI({
    messages: [
      { role: 'system', content: IMPACT_SYSTEM },
      {
        role: 'user',
        content: `The change to "${after.title}": ${draft.headline}\n${JSON.stringify(details)}\n\nAffected: ${JSON.stringify(sure.map((s) => ({ ...s, purpose: learned.find((f) => f.id === s.id)?.purpose })))}\n\nOther functions: ${JSON.stringify(others.map((f) => ({ id: f.id, purpose: f.purpose, rows: f.rows })))}`,
      },
    ],
    tools: [saveImpact],
    tool_choice: { type: 'function', function: { name: 'save_impact' } },
    max_completion_tokens: 8000,
  });
  type Said = { id?: string; line?: string; check?: string; howItRelates?: string };
  const said = (args(res2) ?? {}) as { affected?: Said[]; maybe?: Said[] };
  draft.affected = sure.map((s) => {
    const a = said.affected?.find((x) => x.id === s.id);
    return { ...s, line: text(a?.line), check: text(a?.check) };
  });
  draft.maybe = (said.maybe ?? []).flatMap((m) => {
    const f = others.find((o) => o.id === m.id);
    return f ? [{ id: f.id, fn: f.fn, tickets: f.tickets, letters: [], data: '', uses: text(m.howItRelates), line: text(m.line), check: text(m.check) }] : [];
  });
  return draft;
}

// The queue consumer for a change: the draft, or Couldn't Check the Edit, or AI Budget Used Up (nothing half-made is kept).
export async function checkEdit(pageId: string) {
  const rec = await store.getPage(pageId);
  const edit = rec?.edit;
  if (!rec || !edit || rec.state !== 'review' || rec.draft) return;
  let result: Partial<store.PageRecord>;
  try {
    result = { draft: await draftFor(rec, edit) };
  } catch (e) {
    if (!(e instanceof BudgetUsedUp)) console.error('Checking an edit failed', e);
    result = { state: e instanceof BudgetUsedUp ? 'held' : 'failed' };
  }
  // A newer edit while the AI worked has its own check on the queue: this one is dropped.
  const now = await store.getPage(pageId);
  if (now?.state !== 'review' || now.edit?.toVersion !== edit.toVersion || now.draft) return;
  if (result.draft && now.posted) result.draft.posted = now.posted;
  await store.putPage({ ...now, ...result });
}
