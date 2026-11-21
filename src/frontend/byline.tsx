// The window from the item under the page title (S-01): what every state means, no actions.
// The actions (mark as ready, review) live in Mise en Place; the link opens this doc there.
import React from 'react';
import ForgeReconciler, { DynamicTable, Link, Stack, Text, useProductContext } from '@forge/react';
import { notReqText, notReqTip, stateText, stateTip, type PageState } from '../types';

const APP_ID = '69aa4cf1-a004-42d8-a189-364a12496433';
const head = { cells: [{ key: 'status', content: 'Status' }, { key: 'means', content: 'What It Means' }] };
const rows = [
  ...(Object.keys(stateText) as PageState[]).map((s) => [s, stateText[s], stateTip[s]]),
  ['notReq', notReqText, notReqTip],
].map(([key, text, tip]) => ({
  key,
  cells: [{ key: 'status', content: `Mise en Place: ${text}` }, { key: 'means', content: tip }],
}));

const App = () => {
  const ctx = useProductContext();
  const ext = ctx?.extension as { space?: { key?: string }; content?: { id?: string } } | undefined;
  // ponytail: the app page doesn't read /doc/<id> yet; it opens on its main view until "Mark as Ready" moves there.
  const href = ctx && `/wiki/spaces/${ext?.space?.key}/apps/${APP_ID}/${ctx.environmentId}/mise-en-place/doc/${ext?.content?.id}`;
  return (
    <Stack space="space.200">
      {href && <Text><Link href={href}>Open This Doc in Mise en Place</Link></Text>}
      <DynamicTable head={head} rows={rows} />
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
