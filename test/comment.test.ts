// T-0.2: the Jira comment one ticket gets (S-06), its parts in order. The draft is made up here (never the prepared sample docs).
import { describe, expect, it } from 'vitest';
import { buildComment } from '../src/comment';
import type { Affected, Draft } from '../src/types';

type Node = { type: string; text?: string; attrs?: { text?: string }; content?: Node[]; marks?: { type: string; attrs?: Record<string, string> }[] };
const textOf = (n: Node): string => n.text ?? n.attrs?.text ?? (n.content ?? []).map(textOf).join(n.type === 'bulletList' ? '\n' : '');

const fn = (key: string, name: string): Affected => ({ id: `p/${name}`, fn: name, tickets: [key], letters: ['R'], data: 'Email', line: `Line for ${name}.`, check: `Check ${name}.` });
const a = fn('ABC-7', 'Send invoice');
const others = [fn('ABC-1', 'Add customer'), fn('ABC-2', 'Close account')];
const draft: Draft = {
  page: { title: 'Add customer', fromVersion: 3, toVersion: 5, editedBy: 'An Editor', editedAt: '' },
  headline: 'Email is now required.',
  change: {
    details: [
      { table: 'Customer', field: 'Email', item: 'Required', before: 'No', after: 'Yes', kind: 'Changed' },
      { table: 'Customer', field: 'Email', item: 'Error message', before: '', after: '"Enter an email."', kind: 'Added' },
      { table: 'Customer', field: 'Hint', item: '', before: 'Optional', after: '', kind: 'Removed' },
    ],
  },
  fns: [],
  affected: [a, ...others],
  maybe: [],
  people: [],
  reviewer: 'A Reviewer',
};
const pageUrl = 'https://example.atlassian.net/wiki/pages/1';

describe('buildComment', () => {
  it('gives the parts in order: change, link, headline, this ticket, check, others, why, mentions, who posted', () => {
    const doc = buildComment({ draft, a, others, why: 'Found in Testing', mentions: [{ accountId: 'acc-1', name: 'Someone' }], pageUrl });
    expect(doc.content.map(textOf)).toEqual([
      'Email · Required: No → Yes\nEmail · Error message: added "Enter an email."\nHint: removed Optional',
      'See the change on the page (Add customer, version 3 → 5)',
      'Email is now required.',
      'For this ticket: Line for Send invoice.',
      'What to check: Check Send invoice.',
      'Also affected: ABC-1 Add customer, ABC-2 Close account',
      'Why: Found in Testing',
      '@Someone ',
      'Suggested by Mise en Place, posted by A Reviewer.',
    ]);
    expect(doc.content[7].content[0]).toEqual({ type: 'mention', attrs: { id: 'acc-1', text: '@Someone' } }); // a real @mention
    expect(doc.content[1].content[0]).toMatchObject({ marks: [{ type: 'link', attrs: { href: pageUrl } }] });
  });

  it('leaves out the others, why and mentions when there are none', () => {
    const doc = buildComment({ draft, a, others: [], why: '', mentions: [], pageUrl });
    expect(doc.content.map(textOf).slice(3)).toEqual([
      'For this ticket: Line for Send invoice.',
      'What to check: Check Send invoice.',
      'Suggested by Mise en Place, posted by A Reviewer.',
    ]);
  });

  it('shows at most 10 lines of change and 10 other tickets, then "and N more"', () => {
    const details = Array.from({ length: 12 }, (_, i) => ({ table: 'T', field: `Field ${i + 1}`, item: '', before: 'a', after: 'b', kind: 'Changed' as const }));
    const many = Array.from({ length: 11 }, (_, i) => fn(`ABC-${i + 10}`, 'Other'));
    const doc = buildComment({ draft: { ...draft, change: { ...draft.change, details } }, a, others: many, why: '', mentions: [], pageUrl });
    const lines = textOf(doc.content[0]).split('\n');
    expect(lines).toHaveLength(11);
    expect(lines[10]).toBe('…and 2 more on the page');
    expect(textOf(doc.content[5])).toMatch(/ABC-19 Other and 1 more$/);
  });
});

describe('waiting for the client (T-9.2, AC-9.2)', () => {
  it('adds one line per question still waiting for the client, after what to check; up to 10, then how many more', () => {
    const doc = buildComment({ draft, a, others: [], why: '', mentions: [], pageUrl, waiting: ['Is a fax number needed?', 'Who can see an email?'] });
    const lines = doc.content.map(textOf);
    expect(lines.slice(4, 7)).toEqual(['What to check: Check Send invoice.', 'Waiting for the client: Is a fax number needed?', 'Waiting for the client: Who can see an email?']);
    const many = buildComment({ draft, a, others: [], why: '', mentions: [], pageUrl, waiting: Array.from({ length: 12 }, (_, i) => `Question ${i + 1}?`) }).content.map(textOf);
    expect(many.filter((l) => l.startsWith('Waiting for the client:'))).toHaveLength(10);
    expect(many).toContain('…and 2 more waiting for the client');
    expect(buildComment({ draft, a, others: [], why: '', mentions: [], pageUrl }).content.map(textOf).join()).not.toContain('Waiting');
  });
});
