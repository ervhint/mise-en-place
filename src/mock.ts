// P4 mock data: what the AI "learns" from five docs, and one change. P6 replaces this with the real Learn and Find steps.
import type { Affected, DocKey, Draft, Learned, Letter, Matrix, Question, Row } from './types';

// Rule 27: every value here is a {placeholder}, numbered only where the shape needs them apart
// (five functions, two tables, eight fields). Plain text on a screen is fixed copy; curly braces will change.
const fnName: Record<DocKey, string> = {
  register: '{functionName1}',
  edit: '{functionName2}',
  book: '{functionName3}',
  sms: '{functionName4}',
  cancel: '{functionName5}',
};
const ticketOf: Record<DocKey, string> = {
  register: '{ticketKey1}',
  edit: '{ticketKey2}',
  book: '{ticketKey3}',
  sms: '{ticketKey4}',
  cancel: '{ticketKey5}',
};

const T1 = '{tableName1}';
const T2 = '{tableName2}';
const F = (n: number) => `{fieldName${n}}`;
const row = (entity: string, field: string, letters: Letter[], alias?: string): Row => ({ entity, field, letters, alias });
const learnedOf = (doc: DocKey, rows: Row[]): Learned => ({ fn: fnName[doc], purpose: '{functionPurpose}', ticket: ticketOf[doc], rows });

const learnedByDoc: Record<DocKey, Learned> = {
  register: learnedOf('register', [1, 2, 3, 4].map((n) => row(T1, F(n), ['C']))),
  edit: learnedOf('edit', [1, 2, 3, 4].map((n) => row(T1, F(n), ['R', 'U']))),
  book: learnedOf('book', [row(T1, F(1), ['R']), row(T1, F(2), ['R']), ...[5, 6, 7, 8].map((n) => row(T2, F(n), ['C']))]),
  sms: learnedOf('sms', [row(T2, F(6), ['R']), row(T2, F(5), ['R']), row(T2, F(8), ['R']), row(T1, F(3), ['R'], '{otherName}')]),
  cancel: learnedOf('cancel', [row(T2, F(6), ['R']), row(T2, F(8), ['U'])]),
};

export const learnedFor = (doc: DocKey): Learned => structuredClone(learnedByDoc[doc]);

// A page whose title names a sample function plays it; any other page plays the next one not yet taken.
export function docForTitle(title: string, taken: DocKey[]): DocKey {
  const t = title.toLowerCase();
  if (t.includes('register')) return 'register';
  if (t.includes('profile')) return 'edit';
  if (t.includes('book')) return 'book';
  if (t.includes('sms') || t.includes('remind')) return 'sms';
  if (t.includes('cancel')) return 'cancel';
  return (['sms', 'edit', 'register', 'book', 'cancel'] as DocKey[]).find((d) => !taken.includes(d)) ?? 'register';
}

// The BA who marks the pages ready (P6 reads the real user).
export const BA = '{baName}';

// The people on each ticket.
const watcher = '{watcherName} (Watcher)';
export const ticketPeople: Record<string, string[]> = {
  [ticketOf.register]: ['{assigneeName1} (Assignee)', watcher],
  [ticketOf.edit]: ['{assigneeName1} (Assignee)', watcher],
  [ticketOf.book]: ['{assigneeName3} (Assignee)', watcher],
  [ticketOf.sms]: ['{assigneeName2} (Assignee)', watcher],
  [ticketOf.cancel]: ['{assigneeName3} (Assignee)', watcher],
};

const hit = (doc: DocKey, letter: Letter, linked: boolean, alias?: string): Affected => ({
  key: ticketOf[doc],
  fn: fnName[doc],
  letter,
  data: F(3),
  linked,
  alias,
  line: '{impactLine}',
  check: '{whatToCheck}',
});
const affected: Affected[] = [hit('register', 'C', true), hit('edit', 'U', true), hit('sms', 'R', false, '{otherName}')];

// The AI's guess from the whole project: functions that don't use the changed data but may still be touched.
const maybe: Affected[] = [{ ...hit('book', 'R', false), data: T1, uses: '{howItRelates}' }];

export function draftFor(): Draft {
  return {
    page: { title: '{pageTitle}', fromVersion: 1, toVersion: 2, editedBy: '{editorName}', editedAt: '{editedAt}' },
    reviewer: BA,
    people: [
      { name: '{assigneeName1}', role: 'Assignee' as const, tickets: [ticketOf.register, ticketOf.edit] },
      { name: '{assigneeName2}', role: 'Assignee' as const, tickets: [ticketOf.sms] },
      { name: '{assigneeName3}', role: 'Assignee' as const, tickets: [ticketOf.book] },
      { name: '{watcherName}', role: 'Watcher' as const, tickets: [ticketOf.register, ticketOf.edit, ticketOf.book, ticketOf.sms] },
    ],
    headline: '{changeHeadline}',
    change: {
      data: F(3),
      details: [
        { item: '{changedItem1}', before: '{oldValue}', after: '{newValue}', kind: 'Changed' },
        { item: '{changedItem2}', before: '{oldValue}', after: '{newValue}', kind: 'Changed' },
        { item: '{changedItem3}', before: '—', after: '{newValue}', kind: 'Added' },
      ],
    },
    affected: structuredClone(affected),
    maybe: structuredClone(maybe),
  };
}

const order: Letter[] = ['C', 'R', 'U', 'D'];
const lifeCycle = Object.values(fnName);

// Functions as rows, tables as columns, letters in C, R, U, D order; plus the gaps.
export function buildMatrix(learned: Learned[]): Matrix {
  const sorted = [...learned].sort((a, b) => lifeCycle.indexOf(a.fn) - lifeCycle.indexOf(b.fn));
  const entities = [...new Set(sorted.flatMap((l) => l.rows.map((r) => r.entity)))];
  const grid: Matrix['grid'] = {};
  for (const l of sorted) {
    grid[l.fn] = {};
    for (const e of entities) {
      const have = new Set(l.rows.filter((r) => r.entity === e).flatMap((r) => r.letters));
      grid[l.fn][e] = order.filter((x) => have.has(x));
    }
  }
  const gaps = Object.fromEntries(
    entities.map((e) => {
      const have = new Set(sorted.flatMap((l) => grid[l.fn][e]));
      return [e, order.filter((x) => !have.has(x))];
    }),
  );
  const dictionary: Matrix['dictionary'] = [];
  for (const e of entities) {
    for (const l of sorted) {
      for (const r of l.rows.filter((x) => x.entity === e)) {
        let d = dictionary.find((x) => x.entity === e && x.field === r.field);
        if (!d) dictionary.push((d = { entity: e, field: r.field, aliases: [], usedBy: [] }));
        if (r.alias && !d.aliases.includes(r.alias)) d.aliases.push(r.alias);
        d.usedBy.push({ fn: l.fn, letters: order.filter((x) => r.letters.includes(x)) });
      }
    }
  }
  return { fns: sorted.map((l) => l.fn), entities, grid, gaps, dictionary };
}

// What the AI could ask about a doc it read (P4 mock; P6: written by the AI from the real page).
const asked: DocKey[] = ['register', 'book', 'cancel'];
export const questionsFor = (pageId: string, doc: DocKey): Question[] =>
  asked.includes(doc) ? [{ id: `${pageId}-0`, pageId, doc: '{pageTitle}', text: '{aiQuestion}' }] : [];

// What the AI could ask about a gap in the CRUD Check, knowing the whole project (P4 mock; P6: written by the AI).
// Only the first table's missing Delete gets one: the AI asks each thing once.
export const gapQuestionsFor = (gaps: Matrix['gaps']): Question[] =>
  gaps[T1]?.includes('D') ? [{ id: 'gap-1-D', pageId: '', doc: 'CRUD Check', table: T1, text: '{aiQuestion}' }] : [];
