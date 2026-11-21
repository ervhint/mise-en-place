// P4 mock data for the Clinic Booking example (docs/EXAMPLE-PROJECT.md): the five requirement pages,
// what the AI "learns" from each, and the phone-number change. P6 replaces this with the real Learn and Find steps.
import type { Affected, DocKey, Draft, Learned, Letter, Matrix, Question, Row } from './types';

export const samplePages: { doc: DocKey; title: string; ticket: string }[] = [
  { doc: 'register', title: 'Register patient', ticket: 'CLINIC-1' },
  { doc: 'edit', title: 'Edit patient profile', ticket: 'CLINIC-2' },
  { doc: 'book', title: 'Book appointment', ticket: 'CLINIC-3' },
  { doc: 'sms', title: 'Send reminder SMS', ticket: 'CLINIC-4' },
  { doc: 'cancel', title: 'Cancel appointment', ticket: 'CLINIC-5' },
];

export const sampleTickets = samplePages.map((p) => ({ label: `${p.ticket} ${p.title}`, value: p.ticket }));

const P = 'Patient';
const A = 'Appointment';
const row = (entity: string, field: string, letters: Letter[], alias?: string): Row => ({ entity, field, letters, alias });

const learnedByDoc: Record<DocKey, Learned> = {
  register: {
    fn: 'Register patient',
    purpose: 'A new patient fills in the form and gets a patient record.',
    ticket: 'CLINIC-1',
    rows: [
      row(P, 'Full name', ['C']),
      row(P, 'Date of birth', ['C']),
      row(P, 'Phone number', ['C']),
      row(P, 'Email', ['C']),
    ],
  },
  edit: {
    fn: 'Edit patient profile',
    purpose: 'A patient changes their own details.',
    ticket: 'CLINIC-2',
    rows: [
      row(P, 'Full name', ['R', 'U']),
      row(P, 'Date of birth', ['R', 'U']),
      row(P, 'Phone number', ['R', 'U']),
      row(P, 'Email', ['R', 'U']),
    ],
  },
  book: {
    fn: 'Book appointment',
    purpose: 'A patient picks a doctor and a free 15-minute slot.',
    ticket: 'CLINIC-3',
    rows: [
      row(P, 'Full name', ['R']),
      row(P, 'Date of birth', ['R']),
      row(A, 'Doctor', ['C']),
      row(A, 'Date and time', ['C']),
      row(A, 'Reason', ['C']),
      row(A, 'Status', ['C']),
    ],
  },
  sms: {
    fn: 'Send reminder SMS',
    purpose: 'The day before, the system texts the patient a reminder.',
    ticket: 'CLINIC-4',
    rows: [
      row(A, 'Date and time', ['R']),
      row(A, 'Doctor', ['R']),
      row(A, 'Status', ['R']),
      row(P, 'Phone number', ['R'], 'patient mobile'),
    ],
  },
  cancel: {
    fn: 'Cancel appointment',
    purpose: 'A patient or staff member cancels a booking.',
    ticket: 'CLINIC-5',
    rows: [row(A, 'Date and time', ['R']), row(A, 'Status', ['U'])],
  },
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

// The BA who writes the pages and marks them ready (mock; P6 reads the real user).
export const BA = 'Maya Lestari';

// The people on each ticket (mock names, not real accounts: docs/EXAMPLE-PROJECT.md §3).
const tester = 'Sari Wijaya (Watcher)';
export const ticketPeople: Record<string, string[]> = {
  'CLINIC-1': ['Dita Pratama (Assignee)', tester],
  'CLINIC-2': ['Dita Pratama (Assignee)', tester],
  'CLINIC-3': ['Rudi Hartono (Assignee)', tester],
  'CLINIC-4': ['Bayu Santoso (Assignee)', tester],
  'CLINIC-5': ['Rudi Hartono (Assignee)', tester],
};

const affected: Affected[] = [
  {
    key: 'CLINIC-1',
    fn: 'Register patient',
    letter: 'C',
    data: 'phone number',
    linked: true,
    line: 'The form can no longer save a patient without a phone number.',
    check: 'Try saving with no phone number, and with letters in it.',
  },
  {
    key: 'CLINIC-2',
    fn: 'Edit patient profile',
    letter: 'U',
    data: 'phone number',
    linked: true,
    line: 'Editing must not let someone clear the phone number.',
    check: 'Try clearing the phone number on My Profile.',
  },
  {
    key: 'CLINIC-4',
    fn: 'Send reminder SMS',
    letter: 'R',
    data: 'phone number',
    linked: false,
    alias: 'patient mobile',
    line: 'The rule "skip the SMS if the patient has no mobile number" may not be needed anymore.',
    check: 'Check whether the "skip the SMS" rule can be removed.',
  },
];

// The AI's guess from the whole project: functions that don't use the changed data but may still be touched.
const maybe: Affected[] = [
  {
    key: 'CLINIC-3',
    fn: 'Book appointment',
    letter: 'R',
    data: 'patient',
    linked: false,
    uses: 'Reads the patient, not the phone number',
    line: 'Patients saved before this change may have no phone number. If booking now expects one, these patients may not be able to book.',
    check: 'Book an appointment for a patient saved before the change, with no phone number.',
  },
];

export function draftFor(title: string): Draft {
  return {
    page: { title, fromVersion: 1, toVersion: 2, editedBy: 'Maya Lestari', editedAt: '19 Nov, 14:20' },
    reviewer: 'Maya Lestari',
    people: [
      { name: 'Dita Pratama', role: 'Assignee' as const, tickets: ['CLINIC-1', 'CLINIC-2'] },
      { name: 'Bayu Santoso', role: 'Assignee' as const, tickets: ['CLINIC-4'] },
      { name: 'Rudi Hartono', role: 'Assignee' as const, tickets: ['CLINIC-3'] },
      { name: 'Sari Wijaya', role: 'Watcher' as const, tickets: ['CLINIC-1', 'CLINIC-2', 'CLINIC-3', 'CLINIC-4'] },
    ],
    headline: 'Phone number is now required when registering a patient, and must be digits only.',
    change: {
      data: 'Phone number',
      details: [
        { item: 'Required', before: 'No', after: 'Yes', kind: 'Changed' },
        { item: 'Format', before: 'Any text', after: 'Digits only, 10 to 15', kind: 'Changed' },
        { item: 'Error message', before: '(none)', after: '"Enter a phone number."', kind: 'Added' },
      ],
    },
    affected: structuredClone(affected),
    maybe: structuredClone(maybe),
  };
}

const order: Letter[] = ['C', 'R', 'U', 'D'];
const lifeCycle = samplePages.map((p) => p.title);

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
const questionsByDoc: Partial<Record<DocKey, string[]>> = {
  register: ['What happens to patients saved before the phone number was required?'],
  book: ['Can a doctor have two appointments at the same time?'],
  cancel: ['How long are cancelled appointments kept?'],
};
export const questionsFor = (pageId: string, title: string, doc: DocKey): Question[] =>
  (questionsByDoc[doc] ?? []).map((text, i) => ({ id: `${pageId}-${i}`, pageId, doc: title, text }));

// What the AI could ask about a gap in the CRUD Check, knowing the whole project (P4 mock; P6: written by the AI).
// Appointment has no delete either, but the AI's question on Cancel appointment already asks it, so it isn't asked twice.
const gapText: Record<string, string> = {
  'Patient-D': "Nothing deletes a patient yet. Can a patient's record ever be removed, for example when they ask?",
};
export const gapQuestionsFor = (gaps: Matrix['gaps']): Question[] =>
  Object.entries(gaps).flatMap(([table, letters]) =>
    letters.filter((l) => gapText[`${table}-${l}`]).map((l) => ({ id: `gap-${table}-${l}`, pageId: '', doc: 'CRUD Check', table, text: gapText[`${table}-${l}`] })),
  );
