// U13: the docs waiting for review on the app page (Change to Review, held, failed or still checking), newest edit first.
import type { PageRecord } from './store';
import type { WaitingChange } from './types';

const docOf = (id: string) => id.slice(0, id.indexOf('/'));

export function waitingChanges(pages: PageRecord[]): WaitingChange[] {
  return pages
    .filter((p) => p.state === 'review' || p.state === 'held' || p.state === 'failed')
    .flatMap((p) => {
      const e = p.draft?.page ?? p.edit;
      if (!e) return [];
      const affected = p.draft?.affected;
      return [{
        pageId: p.pageId,
        title: e.title || p.title,
        state: p.state,
        fromVersion: e.fromVersion,
        toVersion: e.toVersion,
        editedAt: e.editedAt,
        ...(p.draft ? { headline: p.draft.headline, functionCount: affected!.length, otherDocCount: new Set(affected!.map((a) => docOf(a.id)).filter((id) => id !== p.pageId)).size } : {}),
      }];
    })
    .sort((a, b) => b.editedAt.localeCompare(a.editedAt));
}
