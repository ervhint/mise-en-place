// The Jira comment one ticket gets (S-06), as ADF (Atlassian Document Format).
// Used by the Review preview now and by the real post in P6, so the preview is exactly what Jira shows.
// Order from the readers' research (docs/DESIGN.md §5, rounds 2 and 5): the exact change, the link to the page,
// the AI's one-line summary, this ticket, what to check, other tickets, why, the @mentions, who posted it.
import type { Affected, Draft } from './types';

type Mark = { type: string; attrs?: Record<string, string> };
type Inline = { type: 'text'; text: string; marks?: Mark[] };
const t = (text: string, ...marks: Mark[]): Inline => (marks.length ? { type: 'text', text, marks } : { type: 'text', text });
const p = (...content: Inline[]) => ({ type: 'paragraph', content });
const strong: Mark = { type: 'strong' };
const MAX = 10; // lines of change, and other tickets, before "and N more"
const bullets = (lines: string[]) => ({
  type: 'bulletList',
  content: lines.map((l) => ({ type: 'listItem', content: [p(t(l))] })),
});

export function buildComment(opts: {
  draft: Draft;
  a: Affected;
  others: Affected[];
  why: string;
  mentions: string[];
  pageUrl: string;
}) {
  const { draft, a, others, why, mentions, pageUrl } = opts;
  const { page, change } = draft;
  const lines = change.details.map((d) =>
    d.kind === 'Added' ? `${d.item}: added ${d.after}` : d.kind === 'Removed' ? `${d.item}: removed ${d.before}` : `${d.item}: ${d.before} → ${d.after}`,
  );
  const more = (n: number) => (n > 0 ? ` and ${n} more` : '');
  const otherNames = others.slice(0, MAX).map((o) => `${o.key} ${o.fn}`).join(', ') + more(others.length - MAX);
  const content = [
    bullets(lines.length > MAX ? [...lines.slice(0, MAX), `…${more(lines.length - MAX).trim()} on the page`] : lines),
    p(t('See the change on the page', { type: 'link', attrs: { href: pageUrl } }), t(` (${page.title}, version ${page.fromVersion} → ${page.toVersion})`)),
    p(t(draft.headline)),
    p(t('For this ticket: ', strong), t(a.line)),
    p(t('What to check: ', strong), t(a.check)),
    ...(others.length ? [p(t('Also affected: ', strong), t(otherNames))] : []),
    ...(why ? [p(t('Why: ', strong), t(why))] : []),
    ...(mentions.length ? [p(t(mentions.map((m) => `@${m}`).join(' ')))] : []),
    p(t(`Suggested by Mise en Place, posted by ${draft.reviewer}.`, { type: 'em' })),
  ];
  return { type: 'doc', version: 1, content };
}
