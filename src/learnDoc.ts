// U3: the queue worker that learns one doc with the AI. The screen put a job on the queue (readPage) and asks for it (getJob).
import { askAI, BudgetUsedUp, estimate } from './ai';
import { getPageBody, ticketsIn } from './confluence';
import { buildMatrix } from './matrix';
import * as store from './store';
import type { Learned, Letter, Question } from './types';

export const LETTERS: Letter[] = ['C', 'R', 'U', 'D'];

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
Also write the questions this doc leaves open, as a business analyst would ask the client, knowing the whole project. Do not repeat a question in "Already asked". Ask nothing when nothing is open.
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
Answer with the save_gap_questions tool.`;

export const args = (res: { choices: { message: { tool_calls?: { function: { arguments: unknown } }[] } }[] }) => {
  const a = res.choices[0]?.message.tool_calls?.[0]?.function.arguments as unknown;
  return typeof a === 'string' ? JSON.parse(a) : a;
};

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
export function clean(fns: AiFn[], pageTickets: string[]): Learned[] {
  return fns
    .map((f) => ({
      fn: (f.name ?? '').trim(),
      ...(f.purpose?.trim() ? { purpose: f.purpose.trim() } : {}),
      tickets: [...new Set((f.tickets ?? []).filter((t) => pageTickets.includes(t)))],
      rows: (f.rows ?? [])
        .map((r) => ({
          entity: (r.table ?? '').trim(),
          field: (r.field ?? '').trim(),
          letters: LETTERS.filter((l) => r.letters?.includes(l)),
          ...(r.otherName?.trim() ? { alias: r.otherName.trim() } : {}),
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
async function gapQuestions(spaceId: string, pageId: string, fns: Learned[], earlier: Question[]): Promise<store.NewQuestion[]> {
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
    max_completion_tokens: 4000,
  });
  const found = (args(res) as { questions?: { table?: string; letter?: string; text?: string }[] } | undefined)?.questions ?? [];
  return found
    .filter((q) => q.text?.trim() && todo.some((g) => g.table === q.table && g.letter === q.letter))
    .map((q) => ({ text: q.text!.trim(), table: q.table, letter: q.letter as Letter }));
}

// About what reading this doc costs, before reading it: what is sent is known, the answer's length is a guess.
export async function readCost(pageId: string) {
  const page = await getPageBody(pageId);
  const memory = await projectMemory(page.spaceId, pageId);
  const sent = SYSTEM.length + JSON.stringify(saveFunctions).length + JSON.stringify(memory).length + page.body.length + 3000; // +3000: the gap question call
  // ponytail: the answer's length is guessed from the doc's length; tune it from real readings if estimates drift
  return estimate(sent, 300 + page.body.length / 30);
}

export async function learn(pageId: string): Promise<store.Job> {
  const at = new Date().toISOString();
  try {
    const page = await getPageBody(pageId);
    const tickets = ticketsIn(page.body);
    const memory = await projectMemory(page.spaceId, pageId);
    const earlier = (await store.allQuestions()).filter((q) => q.spaceId === page.spaceId);
    const res = await askAI({
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `Project memory:\n${JSON.stringify(memory)}\n\nAlready asked: ${JSON.stringify(earlier.map((q) => q.text))}\n\nJira keys on this page: ${tickets.join(', ') || 'none'}\n\nThe doc "${page.title}" (Confluence storage format):\n${page.body}`,
        },
      ],
      tools: [saveFunctions],
      tool_choice: { type: 'function', function: { name: 'save_functions' } },
      max_completion_tokens: 16000,
    });
    const found = args(res) as { functions?: AiFn[]; questions?: string[] } | undefined;
    const fns = clean(found?.functions ?? [], tickets);
    if (!fns.length) return { status: 'failed', error: 'none', at };
    const asked = earlier.map((q) => q.text);
    const questions: store.NewQuestion[] = (found?.questions ?? [])
      .map((t) => String(t).trim())
      .filter((t, i, all) => t && !asked.some((a) => a.toLowerCase() === t.toLowerCase()) && all.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i)
      .map((text) => ({ text }));
    try {
      questions.push(...(await gapQuestions(page.spaceId, pageId, fns, earlier)));
    } catch (e) {
      // the reading is paid for and good: a failed gap question (or a budget that ran out between the calls) doesn't throw it away
      console.error('Asking about the gaps failed', e);
    }
    return { status: 'done', fns, questions, version: page.version?.number, at };
  } catch (e) {
    if (!(e instanceof BudgetUsedUp)) console.error('Learning a doc failed', e);
    return { status: 'failed', error: e instanceof BudgetUsedUp ? 'budget' : 'ai', at };
  }
}

// The queue consumer: one event per doc to learn.
export async function worker(event: { body: { pageId: string } }) {
  const { pageId } = event.body;
  await store.putJob(pageId, await learn(pageId));
}
