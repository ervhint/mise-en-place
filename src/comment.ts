// The Jira comment one ticket gets (S-06), as ADF (Atlassian Document Format).
// Used by the Review preview now and by the real post in P6, so the preview is exactly what Jira shows.
// Order from the readers' research (docs/DESIGN.md §5, rounds 2 and 5): the exact change, the link to the page,
// the AI's one-line summary, this ticket, what to check, other tickets, why, the @mentions, who posted it.
import type { Affected, Detail, Draft } from './types';

type Mark = { type: string; attrs?: Record<string, string> };
type Inline = { type: 'text'; text: string; marks?: Mark[] } | { type: 'mention'; attrs: { id: string; text: string } };
const t = (text: string, ...marks: Mark[]): Inline => (marks.length ? { type: 'text', text, marks } : { type: 'text', text });
const p = (...content: Inline[]) => ({ type: 'paragraph', content });
const strong: Mark = { type: 'strong' };
const MAX = 10; // lines of change, and other tickets, before "and N more"
const bullets = (lines: string[]) => ({
  type: 'bulletList',
  content: lines.map((l) => ({ type: 'listItem', content: [p(t(l))] })),
});

// A What Changed row's name: its field (or table) and what about it changed, e.g. "Phone number · Required" (Shapes S4).
export const detailName = (d: Detail) => [d.field || d.table, d.item].filter(Boolean).join(' · ');
// The page a function comes from: its id is "<pageId>/<function name>" (Shapes S2).
export const docOf = (a: Affected) => a.id.slice(0, a.id.indexOf('/'));
// A function with its tickets, e.g. "SHOP-1 Place order".
export const fnName = (a: Affected) => [...a.tickets, a.fn].join(' ');

export function buildComment(opts: {
  draft: Draft;
  a: Affected;
  others: Affected[];
  why: string;
  mentions: { accountId: string; name: string }[]; // a real @mention each: Jira notifies them its own way
  pageUrl: string;
  waiting?: string[]; // questions from this ticket's doc still waiting for the client (AC-9.2)
}) {
  const { draft, a, others, why, mentions, pageUrl, waiting = [] } = opts;
  const { page, change } = draft;
  const lines = change.details.map((d) =>
    d.kind === 'Added' ? `${detailName(d)}: added ${d.after}` : d.kind === 'Removed' ? `${detailName(d)}: removed ${d.before}` : `${detailName(d)}: ${d.before} → ${d.after}`,
  );
  const more = (n: number) => (n > 0 ? ` and ${n} more` : '');
  const otherNames = others.slice(0, MAX).map(fnName).join(', ') + more(others.length - MAX);
  const content = [
    bullets(lines.length > MAX ? [...lines.slice(0, MAX), `…${more(lines.length - MAX).trim()} on the page`] : lines),
    p(t('See the change on the page', { type: 'link', attrs: { href: pageUrl } }), t(` (${page.title}, version ${page.fromVersion} → ${page.toVersion})`)),
    // never an empty line: Jira shows an empty text as "Unsupported text" (8 Dec)
    ...(draft.headline ? [p(t(draft.headline))] : []),
    ...(a.line ? [p(t('For this ticket: ', strong), t(a.line))] : []),
    ...(a.check ? [p(t('What to check: ', strong), t(a.check))] : []),
    ...waiting.slice(0, MAX).map((q) => p(t('Waiting for the client: ', strong), t(q))),
    ...(waiting.length > MAX ? [p(t(`…${more(waiting.length - MAX).trim()} waiting for the client`))] : []),
    ...(others.length ? [p(t('Also affected: ', strong), t(otherNames))] : []),
    ...(why ? [p(t('Why: ', strong), t(why))] : []),
    ...(mentions.length ? [p(...mentions.flatMap((m): Inline[] => [{ type: 'mention', attrs: { id: m.accountId, text: `@${m.name}` } }, t(' ')]))] : []),
    p(t(`Suggested by Mise en Place, posted by ${draft.reviewer}.`, { type: 'em' })),
  ];
  return { type: 'doc', version: 1, content };
}
