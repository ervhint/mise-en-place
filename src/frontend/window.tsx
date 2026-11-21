// The one window for a page (S-01 states: Ready Check, What the App Learned, Ready, Review…).
// Opened from Docs in This Space on the app page.
import { useEffect, useState } from 'react';
import { Box, Button, DynamicTable, Heading, Inline, Spinner, Stack, Text, xcss } from '@forge/react';
import { invoke, router } from '@forge/bridge';
import type { PageView } from '../types';
import { Learn } from './learn';
import { Review } from './review';
import { AiTag, budgetText, Buttons, LetterTag, LinkButton, Muted, Notice, tableEnd, verb } from './ui';

// e.g. "Register patient, version 1, marked ready by Maya Lestari, 19 Nov" (no date for docs marked ready before 3.59).
const readyLine = (v: PageView) =>
  [v.title, `version ${v.readyVersion ?? 1}`, v.readyBy && `marked ready by ${v.readyBy}`, v.readyAt && new Date(v.readyAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]
    .filter(Boolean)
    .join(', ');

// Only as wide as the link, so the empty space beside it isn't clickable.
const fitLink = xcss({ width: 'fit-content' });

function ReadyInfo({ v, close, onSeeDictionary }: { v: PageView; close: () => void; onSeeDictionary?: (fn: string) => void }) {
  const rows = (v.learned?.rows ?? []).map((r, i) => ({
    key: `${r.entity}-${r.field}-${i}`,
    cells: [
      { key: 'table', content: <Text>{r.entity}</Text> },
      { key: 'field', content: <Text>{r.field}</Text> },
      // Tags straight in the row (no Letters wrapper): the wrapper is taller than a tag and pushed the text below the other cells.
      {
        key: 'letter',
        content: (
          <Inline space="space.050" alignBlock="center">
            {r.letters.map((l) => <LetterTag key={l} letter={l} />)}
            <Text>{r.letters.map((l) => verb[l]).join(', ')}</Text>
          </Inline>
        ),
      },
    ],
  }));
  const fn = v.learned?.fn;
  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading size="medium">Ready, Watching for Changes</Heading>
        <Muted>{readyLine(v)}</Muted>
      </Stack>
      {v.learned && (
        <Stack space="space.100">
          <Inline space="space.100" alignBlock="baseline">
            <Heading size="xsmall">Data It Uses</Heading>
            <AiTag>Learned by the AI</AiTag>
          </Inline>
          <Box xcss={tableEnd}>
            <DynamicTable
              head={{ cells: [{ key: 'table', content: 'Table', width: 16 }, { key: 'field', content: 'Field', width: 21 }, { key: 'letter', content: 'What It Does', width: 63 }] }}
              rows={rows}
              rowsPerPage={20}
            />
          </Box>
          {fn && onSeeDictionary && (
            <Box xcss={fitLink}>
              <LinkButton onClick={() => onSeeDictionary(fn)}>See in Data Dictionary</LinkButton>
            </Box>
          )}
        </Stack>
      )}
      {v.learned && <Muted>{`Linked ticket: ${v.learned.ticket ?? '—'}`}</Muted>}
      <Buttons><Button appearance="primary" onClick={close}>Close</Button></Buttons>
    </Stack>
  );
}

export const PageWindow = ({ onClose, pageId, onSeeDictionary }: { onClose?: () => void; pageId?: string; onSeeDictionary?: (fn: string) => void } = {}) => {
  const close = onClose ?? (() => router.reload());
  const [v, setV] = useState<PageView | null>(null);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const load = () =>
    invoke<PageView>('getPageView', { pageId })
      .then((x) => setV(x as PageView))
      .catch(() => setFailed(true));
  useEffect(() => {
    load();
  }, []);

  if (failed) {
    return (
      <Notice look="error" title="Couldn't Open Mise en Place" onClose={close}>
        Close this window and try again.
      </Notice>
    );
  }
  if (!v) return <Spinner label="Loading" />;

  if (v.state === 'writing') return <Learn view={v} onClose={close} />;
  if (v.state === 'ready') return <ReadyInfo v={v} close={close} onSeeDictionary={onSeeDictionary} />;
  if (v.state === 'review' && v.draft) return <Review view={v} onClose={close} />;

  if (v.state === 'held') {
    return (
      <Notice look="warning" title="AI Budget Used Up" onClose={close}>
        {budgetText}
      </Notice>
    );
  }

  // failed
  const retry = async () => {
    setRetrying(true);
    await invoke('retryCheck', { pageId: v.pageId });
    setRetrying(false);
    load();
  };
  return (
    <Notice look="error" title="Couldn't Check the Edit" onClose={close} action={{ label: 'Try Again', onClick: retry, busy: retrying ? 'Checking…' : undefined }}>
      The AI didn't answer. Nothing was posted, and the edit is kept.
    </Notice>
  );
};
