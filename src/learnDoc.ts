// U3: the queue worker that learns one doc with the AI. The screen put a job on the queue (readPage) and asks for it (getJob).
import { askAI, BudgetUsedUp } from './ai';
import { getPageBody, ticketsIn } from './confluence';
import * as store from './store';
import type { Learned, Letter } from './types';

const LETTERS: Letter[] = ['C', 'R', 'U', 'D'];

// The AI answers through this tool, so the answer always has this shape.
const saveFunctions = {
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
Answer with the save_functions tool.`;

type AiFn = { name?: string; purpose?: string; tickets?: string[]; rows?: { table?: string; field?: string; letters?: string[]; otherName?: string }[] };

// What this space (this project, US-25) already knows: every table and field, its other names, and the functions.
async function projectMemory(spaceId: string, pageId: string) {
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
function clean(fns: AiFn[], pageTickets: string[]): Learned[] {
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

export async function learn(pageId: string): Promise<store.Job> {
  const at = new Date().toISOString();
  try {
    const page = await getPageBody(pageId);
    const tickets = ticketsIn(page.body);
    const memory = await projectMemory(page.spaceId, pageId);
    const res = await askAI({
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `Project memory:\n${JSON.stringify(memory)}\n\nJira keys on this page: ${tickets.join(', ') || 'none'}\n\nThe doc "${page.title}" (Confluence storage format):\n${page.body}`,
        },
      ],
      tools: [saveFunctions],
      tool_choice: { type: 'function', function: { name: 'save_functions' } },
      max_completion_tokens: 16000,
    });
    const args = res.choices[0]?.message.tool_calls?.[0]?.function.arguments as unknown;
    const found = (typeof args === 'string' ? JSON.parse(args) : args) as { functions?: AiFn[] } | undefined;
    const fns = clean(found?.functions ?? [], tickets);
    if (!fns.length) return { status: 'failed', error: 'none', at };
    return { status: 'done', fns, version: page.version?.number, at };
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
