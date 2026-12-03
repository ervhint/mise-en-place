import { checkEdit } from './checkEdit';
import { worker as learnWorker } from './learnDoc';

export { handler, bylineProps } from './resolvers';
export { trigger } from './events';

// The one queue consumer: learn a doc (U3) or check an edit (U5).
export const worker = (event: { body: { pageId: string; kind?: 'change' } }) =>
  event.body.kind === 'change' ? checkEdit(event.body.pageId) : learnWorker(event);

// U8: the Rovo agent's action (read only).
export { readProject } from './agent';
