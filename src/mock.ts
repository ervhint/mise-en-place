// P4 mock data still left: the example change (U5), the people on tickets (U6) and the AI's questions (U4).
import type { Affected, Draft, Letter } from './types';

// Rule 27: every value here is a {placeholder}. The five functions and tickets the example draft names (U5 replaces the draft).
const fnName = ['{functionName1}', '{functionName2}', '{functionName3}', '{functionName4}', '{functionName5}'];
const ticketOf = ['{ticketKey1}', '{ticketKey2}', '{ticketKey3}', '{ticketKey4}', '{ticketKey5}'];
const [register, edit, book, sms] = [0, 1, 2, 3];
const T1 = '{tableName1}';
const F = (n: number) => `{fieldName${n}}`;

// The BA who reviews the example draft (U5 reads the real user).
const BA = '{baName}';

// The people on each ticket.
const watcher = '{watcherName} (Watcher)';
export const ticketPeople: Record<string, string[]> = {
  [ticketOf[register]]: ['{assigneeName1} (Assignee)', watcher],
  [ticketOf[edit]]: ['{assigneeName1} (Assignee)', watcher],
  [ticketOf[book]]: ['{assigneeName3} (Assignee)', watcher],
  [ticketOf[sms]]: ['{assigneeName2} (Assignee)', watcher],
  [ticketOf[4]]: ['{assigneeName3} (Assignee)', watcher],
};

const hit = (doc: number, letter: Letter, linked: boolean, alias?: string): Affected => ({
  key: ticketOf[doc],
  fn: fnName[doc],
  letter,
  data: F(3),
  linked,
  alias,
  line: '{impactLine}',
  check: '{whatToCheck}',
});
const affected: Affected[] = [hit(register, 'C', true), hit(edit, 'U', true), hit(sms, 'R', false, '{otherName}')];

// The AI's guess from the whole project: functions that don't use the changed data but may still be touched.
const maybe: Affected[] = [{ ...hit(book, 'R', false), data: T1, uses: '{howItRelates}' }];

export function draftFor(page: Draft['page']): Draft {
  return {
    page,
    reviewer: BA,
    people: [
      { name: '{assigneeName1}', role: 'Assignee' as const, tickets: [ticketOf[register], ticketOf[edit]] },
      { name: '{assigneeName2}', role: 'Assignee' as const, tickets: [ticketOf[sms]] },
      { name: '{assigneeName3}', role: 'Assignee' as const, tickets: [ticketOf[book]] },
      { name: '{watcherName}', role: 'Watcher' as const, tickets: [ticketOf[register], ticketOf[edit], ticketOf[book], ticketOf[sms]] },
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
