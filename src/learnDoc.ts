// U3: the queue worker that learns one doc with the AI. The screen put a job on the queue (readPage) and asks for it (getJob).
import { askAI, BudgetUsedUp, estimate, record, TIDY_MODEL, TIDY_NAME } from './ai';
import type { Paid } from './ai';
import { docText, getPageBody, ticketsIn } from './confluence';
import { buildMatrix } from './matrix';
import * as store from './store';
import type { Answer, Found, Learned, Letter, Question } from './types';

export const LETTERS: Letter[] = ['C', 'R', 'U', 'D'];

// U9: the open questions this doc (or change) answers, or whose gap it fills. Shared by the reading and the change check.
export const answered = {
  type: 'array',
  description: 'The open questions this doc answers, or whose gap it fills. Empty when it answers none',
  items: {
    type: 'object',
    properties: {
      id: { type: 'string', description: 'The question id, exactly as listed in "Open questions"' },
      answer: { type: 'string', description: 'The answer, as the doc gives it, in one sentence' },
    },
    required: ['id', 'answer'],
  },
};
// Step 1 (8 Dec): every prompt asks for the form's lists as lists; the AI sometimes wrote one as text.
export const LIST_RULE = 'Fill each list as a list, never as text.';
export const ANSWER_RULE = 'Check the open questions too: when the doc answers one, or now does what a gap question asks about, put it in answered with its id and the answer in one sentence. Answer only from what the doc says.';

// This space's questions for the AI, each sent once: the open ones (New or Waiting for the Client) with their ids, so it can
// say which a doc answers, and the closed ones as text, so it never asks them again. `earlier` is every one of them (the
// AI's new questions are checked against all). `about` (a change check, cut 1, 8 Dec): only the questions about this doc's
// data: its own, those of the docs that use one of its tables, and the CRUD Check questions about its tables.
// A reading gets them all: a new doc can answer any open question (AC-9.3).
export async function questionMemory(spaceId: string, about?: { pageId: string; tables: string[] }) {
  const answers = await store.getAnswers();
  const earlier = (await store.allQuestions()).filter((q) => q.spaceId === spaceId);
  const tables = new Set(about?.tables.map((t) => t.toLowerCase()));
  const near = about
    ? new Set([about.pageId, ...(await store.allPages()).filter((p) => p.spaceId === spaceId && p.fns?.some((f) => f.rows.some((r) => tables.has(r.entity.toLowerCase())))).map((p) => p.pageId)])
    : null;
  const sent = earlier.filter((q) => !near || (q.table ? tables.has(q.table.toLowerCase()) : near.has(q.pageId)));
  const isOpen = (q: Question) => !answers[q.id] || answers[q.id].status === 'Waiting' || answers[q.id].status === 'To Write';
  const open = sent.filter(isOpen).map((q) => ({ id: q.id, text: q.text, ...(q.table ? { table: q.table, missing: q.letter } : { doc: q.doc }) }));
  const closed = sent.filter((q) => !isOpen(q)).map((q) => q.text);
  return { earlier, open, prompt: `Open questions: ${JSON.stringify(open)}\n\nAlready asked and closed: ${JSON.stringify(closed)}` };
}

// The AI's answers, kept to the open questions it was given, once each.
export const keepAnswered = (found: unknown, open: { id: string }[]): Found[] =>
  list<Partial<Found>>(found)
    .map((a) => ({ id: String(a.id ?? ''), answer: String(a.answer ?? '').trim() }))
    .filter((a, i, all) => a.answer && open.some((q) => q.id === a.id) && all.findIndex((x) => x.id === a.id) === i);

// The AI's new questions, without one already asked in this space (in any letters) or one it wrote twice.
export const notAskedBefore = (texts: unknown, earlier: Question[]) => {
  const asked = earlier.map((q) => q.text.toLowerCase());
  return list(texts)
    .map(text)
    .filter((t, i, all) => t && !asked.includes(t.toLowerCase()) && all.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i);
};

// Adds the AI's new questions to New, each under its own key (N-9): a doc's own, or a CRUD Check gap's.
export async function addQuestions(qs: store.NewQuestion[] = [], page: { spaceId?: string; pageId: string; title: string }) {
  for (const q of qs) {
    const gap = !!q.table;
    await store.putQuestion({ ...q, id: crypto.randomUUID(), spaceId: page.spaceId ?? '', pageId: gap ? '' : page.pageId, doc: gap ? 'CRUD Check' : page.title, at: new Date().toISOString() });
  }
}

// Closes the questions a doc answered (AC-9.1, AC-9.3), unless the BA closed one in the meantime. Nothing is deleted; Move Back undoes it.
export async function closeAnswered(found: Found[] = [], by: NonNullable<Answer['by']>) {
  for (const f of found) {
    const was = await store.getAnswer(f.id);
    if (was && was.status !== 'Waiting' && was.status !== 'To Write') continue;
    await store.putAnswer(f.id, { ...was, status: 'Answered', answer: f.answer, closedAt: new Date().toISOString(), by });
  }
}

// The AI answers through this tool, so the answer always has this shape.
export const saveFunctions = {
  type: 'function' as const,
  function: {
    name: 'save_functions',
    description: 'Save every function the requirement doc describes, with the data each one creates, reads, updates or deletes.',
    parameters: {
      type: 'object',
      properties: {
        functions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'The function name, as the doc calls it' },
              purpose: { type: 'string', description: 'One short sentence: what the function does for its user. Empty if the doc does not say' },
              tickets: { type: 'array', items: { type: 'string' }, description: 'The Jira keys from the page that are about this function' },
              rows: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    table: { type: 'string', description: 'The table (entity), using the name already known in this project when it is the same thing' },
                    field: { type: 'string', description: 'The field, using the known name when it is the same field. Empty when the doc names only the table' },
                    letters: { type: 'array', items: { type: 'string', enum: LETTERS }, description: 'C create, R read, U update, D delete' },
                    otherName: { type: 'string', description: 'The name this doc gives the field, copied word for word, only when it differs from the known name. Never a description, a value or a rule' },
                  },
                  required: ['table', 'field', 'letters'],
                },
              },
            },
            required: ['name', 'tickets', 'rows'],
          },
        },
        questions: {
          type: 'array',
          items: { type: 'string' },
          description: 'What the doc leaves open that a business analyst would ask the client. Never one already asked. Empty when nothing is open',
        },
        answered,
      },
      required: ['functions'],
    },
  },
};

const SYSTEM = `You are the business analyst of this project, reading one of its requirement docs.
Find every function the doc describes (a doc can describe one, several or none) and, for each, the data it creates (C), reads (R), updates (U) or deletes (D).
Read any layout: prose, user stories, steps, tables, templates. Use only what the doc says; never invent data.
The project memory lists the tables and fields already known from this project's other docs. When this doc names the same table or field with other words, use the known name and put the name this doc uses, copied word for word, in otherName. otherName is only ever a name for the field, never a description of it.
When the doc names a table but no fields, give one row for the table with an empty field.
Give each function the page's Jira keys that are about it; a key can belong to several functions. Use only keys from the list given.
Also write the questions this doc leaves open, as a business analyst would ask the client, knowing the whole project. Never ask again a question in "Open questions" or "Already asked and closed". Ask nothing when nothing is open.
${ANSWER_RULE}
${LIST_RULE}
Answer with the save_functions tool.`;

// A second, small call: which gaps in the CRUD Check are worth a question.
const saveGapQuestions = {
  type: 'function' as const,
  function: {
    name: 'save_gap_questions',
    description: 'Save one question for each gap worth asking about.',
    parameters: {
      type: 'object',
      properties: {
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              table: { type: 'string', description: 'The table, exactly as listed' },
              letter: { type: 'string', enum: LETTERS, description: 'The missing letter, as listed' },
              text: { type: 'string', description: 'The question for the client' },
            },
            required: ['table', 'letter', 'text'],
          },
        },
      },
      required: ['questions'],
    },
  },
};

const GAP_SYSTEM = `You are the business analyst of this project. The CRUD Check lists, for each table, the letters (C create, R read, U update, D delete) that no learned function does yet.
Docs not read yet may fill many of them, so ask only about a gap that looks like a real omission in the project so far. Asking nothing is fine. Never repeat a question in "Already asked".
${LIST_RULE}
Answer with the save_gap_questions tool.`;

// The AI sometimes writes a list (or an object) inside its answer as text, at any depth: read it back as what it is.
const unwrap = (v: unknown): unknown => {
  if (typeof v === 'string' && /^\s*[[{]/.test(v)) {
    try {
      return unwrap(JSON.parse(v));
    } catch {
      return v; // only looked like one: kept as text
    }
  }
  if (Array.isArray(v)) return v.map(unwrap);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unwrap(x)]));
  return v;
};

// Every AI answer comes through here (readings, gap questions, both change calls).
export const args = (res: { choices: { message: { tool_calls?: { function: { arguments: unknown } }[] } }[] }) =>
  unwrap(res.choices[0]?.message.tool_calls?.[0]?.function.arguments) as Record<string, unknown> | undefined;

type AiTool = { type: 'function'; function: { name: string; description: string; parameters: Record<string, unknown> } };

// Every AI answer, in steps (8 Dec, Laras): the free cleaner (`args`) first; when the answer is still not usable, Sonnet
// tidies it: it gets only the answer and the form (no docs) and may only move the content into the form; when even that
// isn't usable, the job stops (Couldn't Read / Couldn't Check) and the raw answer goes to the log, so the cleaner can learn it.
export async function answerOf(res: Awaited<ReturnType<typeof askAI>>, tool: AiTool, usable: (a: Record<string, unknown>) => boolean, paid: Paid) {
  const first = args(res) ?? {};
  if (usable(first)) return first;
  const name = tool.function.name;
  const message = res.choices[0]?.message;
  const raw = message?.tool_calls?.[0]?.function.arguments ?? message?.content;
  const answer = typeof raw === 'string' ? raw : JSON.stringify(raw);
  const tidy = await askAI(
    {
      messages: [
        {
          role: 'system',
          content: `You tidy an answer another AI gave. Put its content into the ${name} form. Copy the content as it is: never add, change or drop anything, and never write text the answer does not have. ${LIST_RULE}\nAnswer with the ${name} tool.`,
        },
        { role: 'user', content: `The answer to tidy:\n${answer}` },
      ],
      tools: [tool],
      tool_choice: { type: 'function', function: { name } },
      max_completion_tokens: 16000,
    },
    paid,
    TIDY_MODEL,
  );
  paid.tidiedBy = TIDY_NAME;
  const second = args(tidy) ?? {};
  if (usable(second)) return second;
  console.error("The AI's answer could not be read", name, answer?.slice(0, 20000));
  throw new Error(`The AI's answer could not be read (${name})`);
}

// A list from the AI: its items that are something, or empty when it isn't a list at all (never a crash).
export const list = <T>(v: unknown): T[] => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []);
// Text from the AI, trimmed; anything else counts as empty.
export const text = (s: unknown) => (typeof s === 'string' ? s.trim() : '');

export type AiFn = { name?: string; purpose?: string; tickets?: string[]; rows?: { table?: string; field?: string; letters?: string[]; otherName?: string }[] };

// What this space (this project, US-25) already knows: every table and field, its other names, and the functions.
export async function projectMemory(spaceId: string, pageId: string) {
  const known = (await store.allPages()).filter((p) => p.spaceId === spaceId && p.pageId !== pageId && p.state !== 'writing' && p.fns?.length);
  const fields = new Map<string, Set<string>>();
  for (const r of known.flatMap((p) => p.fns!.flatMap((f) => f.rows))) {
    const k = `${r.entity} / ${r.field}`;
    if (!fields.has(k)) fields.set(k, new Set());
    if (r.alias) fields.get(k)!.add(r.alias);
  }
  return {
    functions: known.flatMap((p) => p.fns!.map((f) => `${f.fn} (${p.title})`)),
    fields: [...fields].map(([k, aliases]) => (aliases.size ? `${k} (also called: ${[...aliases].join(', ')})` : k)),
  };
}

// The AI's answer, kept to what can be true: known letters, the page's own tickets, rows with a table, functions with a name.
export function clean(fns: unknown, pageTickets: string[]): Learned[] {
  return list<AiFn>(fns)
    .map((f) => ({
      fn: text(f.name),
      ...(text(f.purpose) ? { purpose: text(f.purpose) } : {}),
      tickets: [...new Set(list<string>(f.tickets).filter((t) => pageTickets.includes(t)))],
      rows: list<NonNullable<AiFn['rows']>[number]>(f.rows)
        .map((r) => ({
          entity: text(r.table),
          field: text(r.field),
          letters: LETTERS.filter((l) => [r.letters].flat().includes(l)),
          ...(text(r.otherName) ? { alias: text(r.otherName) } : {}),
        }))
        .filter((r) => r.entity && r.letters.length)
        // one row per field: the AI sometimes names a field again for another letter
        .reduce<Learned['rows']>((rows, r) => {
          const same = rows.find((x) => x.entity === r.entity && x.field === r.field);
          if (!same) return [...rows, r];
          same.letters = LETTERS.filter((l) => same.letters.includes(l) || r.letters.includes(l));
          same.alias ??= r.alias;
          return rows;
        }, []),
    }))
    .filter((f) => f.fn && f.rows.length);
}

// The gap questions after this doc: the gaps of this space's learned docs plus this one, never one asked before (AC-4.2).
async function gapQuestions(spaceId: string, pageId: string, fns: Learned[], earlier: Question[], paid: Paid): Promise<store.NewQuestion[]> {
  const notReq = await store.getNotReq();
  const others = (await store.allPages()).filter((p) => p.spaceId === spaceId && p.pageId !== pageId && !notReq.includes(p.pageId) && p.state !== 'writing' && p.fns?.length);
  const matrix = buildMatrix([...others.flatMap((p) => p.fns!.map((f) => ({ ...f, id: `${p.pageId}/${f.fn}` }))), ...fns.map((f) => ({ ...f, id: `${pageId}/${f.fn}` }))]);
  const todo = Object.entries(matrix.gaps)
    .flatMap(([table, letters]) => letters.map((letter) => ({ table, letter })))
    .filter((g) => !earlier.some((q) => q.table === g.table && q.letter === g.letter))
    .slice(0, 30);
  if (!todo.length) return [];
  const res = await askAI({
    messages: [
      { role: 'system', content: GAP_SYSTEM },
      { role: 'user', content: `Gaps: ${JSON.stringify(todo)}

Functions known: ${JSON.stringify(matrix.fns.map((id) => matrix.names[id]))}

Already asked: ${JSON.stringify(earlier.map((q) => q.text))}` },
    ],
    tools: [saveGapQuestions],
    tool_choice: { type: 'function', function: { name: 'save_gap_questions' } },
    max_completion_tokens: 8000,
  }, paid);
  const found = await answerOf(res, saveGapQuestions, (a) => Array.isArray(a.questions), paid);
  return list<{ table?: string; letter?: string; text?: string }>(found.questions)
    .filter((q) => text(q.text) && todo.some((g) => g.table === q.table && g.letter === q.letter))
    .map((q) => ({ text: text(q.text), table: q.table, letter: q.letter as Letter }));
}

// About what reading this doc costs, before reading it: what is sent is known, the answer's length is a guess.
export async function readCost(pageId: string) {
  const page = await getPageBody(pageId);
  const memory = await projectMemory(page.spaceId, pageId);
  const { prompt } = await questionMemory(page.spaceId);
  const text = docText(page.body);
  const sent = SYSTEM.length + JSON.stringify(saveFunctions).length + JSON.stringify(memory).length + prompt.length + text.length + 3000; // +3000: the gap question call
  // ponytail: the answer's length is guessed from the doc's length; tune it from real readings if estimates drift
  return estimate(sent, 300 + text.length / 10);
}

export async function learn(pageId: string): Promise<store.Job> {
  const at = new Date().toISOString();
  const paid: Paid = { usd: 0 };
  let doc = { spaceId: '', title: '' };
  const row = (what: 'read' | 'gaps', p: Paid, failed?: 'ai' | 'none') => record(p, { spaceId: doc.spaceId, pageId, title: doc.title, what, failed });
  try {
    const page = await getPageBody(pageId);
    doc = page;
    const tickets = ticketsIn(page.body);
    const memory = await projectMemory(page.spaceId, pageId);
    const { earlier, open, prompt } = await questionMemory(page.spaceId);
    const res = await askAI({
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `Project memory:\n${JSON.stringify(memory)}\n\n${prompt}\n\nJira keys on this page: ${tickets.join(', ') || 'none'}\n\nThe doc "${page.title}" (plain text: # headings, - list items, table cells split by |):\n${docText(page.body)}`,
        },
      ],
      tools: [saveFunctions],
      tool_choice: { type: 'function', function: { name: 'save_functions' } },
      max_completion_tokens: 16000,
    }, paid);
    const found = await answerOf(res, saveFunctions, (a) => Array.isArray(a.functions), paid);
    const fns = clean(found.functions, tickets);
    await row('read', paid, fns.length ? undefined : 'none');
    if (!fns.length) {
      // the AI's own answer, so `forge logs` shows why nothing was kept (no tool call, or rows the clean-up dropped)
      console.error('The AI found no functions', JSON.stringify(found));
      return { status: 'failed', error: 'none', at };
    }
    const questions: store.NewQuestion[] = notAskedBefore(found?.questions, earlier).map((text) => ({ text }));
    const gapsPaid: Paid = { usd: 0 };
    try {
      questions.push(...(await gapQuestions(page.spaceId, pageId, fns, earlier, gapsPaid)));
    } catch (e) {
      // the reading is paid for and good: a failed gap question (or a budget that ran out between the calls) doesn't throw it away
      console.error('Asking about the gaps failed', e);
    }
    await row('gaps', gapsPaid);
    return { status: 'done', fns, questions, answered: keepAnswered(found?.answered, open), version: page.version?.number, at };
  } catch (e) {
    if (!(e instanceof BudgetUsedUp)) console.error('Learning a doc failed', e);
    await row('read', paid, 'ai'); // paid for, no result (no row when nothing was paid, or the row is already saved)
    return { status: 'failed', error: e instanceof BudgetUsedUp ? 'budget' : 'ai', at };
  }
}

// The queue consumer: one event per doc to learn.
export async function worker(event: { body: { pageId: string } }) {
  const { pageId } = event.body;
  await store.putJob(pageId, await learn(pageId));
}
