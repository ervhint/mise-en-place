// S-02 Ready Check and S-03 What the App Learned, inside the window under the page title.
import { useEffect, useState } from 'react';
import { Box, Button, DynamicTable, Heading, Inline, Label, Select, Spinner, Stack, Text } from '@forge/react';
import { invoke } from '@forge/bridge';
import type { Learned, Letter, PageView } from '../types';
import { AiTag, budgetLine, budgetText, Buttons, Muted, Notice, tableEnd, verb, waitBox } from './ui';

type Step = 'ask' | 'reading' | 'learned' | 'saved' | 'budget' | 'ai' | 'none';
const letterOptions =(['C', 'R', 'U', 'D'] as Letter[]).map((l) => ({ label: verb[l], value: l }));

type Job = { status: 'waiting' | 'done' | 'failed'; error?: 'budget' | 'ai' | 'none'; fns?: Learned[] };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// "Linked ticket: —", "Linked ticket: KEY-1", "Linked tickets: KEY-1, KEY-2".
export const ticketLine = (tickets: string[]) => `${tickets.length > 1 ? 'Linked tickets' : 'Linked ticket'}: ${tickets.join(', ') || '—'}`;

export function Learn({ view, onClose }: { view: PageView; onClose: () => void }) {
  const [step, setStep] = useState<Step>(view.budgetUsed ? 'budget' : 'ask');
  const [fns, setFns] = useState<Learned[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [cost, setCost] = useState<{ model: string; cost: number; used: number; cap: number } | null>(null);

  // The model and about what the reading costs; the window works without it if the estimate fails.
  useEffect(() => {
    invoke('readCost', { pageId: view.pageId }).then((c) => setCost(c as typeof cost), () => {});
  }, [view.pageId]);

  // The AI reads on a queue: ask for the job every 3 seconds until it is done or failed.
  const read = async () => {
    setStep('reading');
    try {
      const res = (await invoke('readPage', { pageId: view.pageId })) as { waiting?: boolean; error?: 'budget' };
      if (res.error) return setStep(res.error);
      let job: Job | null = null;
      while (!job || job.status === 'waiting') {
        await sleep(3000);
        job = (await invoke('getJob', { pageId: view.pageId })) as Job | null;
      }
      if (job.status === 'failed') return setStep(job.error ?? 'ai');
      setFns(job.fns ?? []);
      setStep('learned');
    } catch {
      setStep('ai');
    }
  };

  const save = async () => {
    if (!fns) return;
    setSaving(true);
    await invoke('saveLearned', { pageId: view.pageId, fns: fns.filter((f) => f.rows.length) });
    setSaving(false);
    setStep('saved');
  };

  if (step === 'ask') {
    return (
      <Stack space="space.300">
        <Heading size="medium">Is This Doc Ready?</Heading>
        <Stack space="space.150">
          <Text>
            {`When you say yes, the app reads "${view.title}" with AI. It learns each function and the data it creates, reads, updates or deletes. You check the result before anything is saved.`}
          </Text>
          {cost && (
            <Stack space="space.050">
              <Muted>{`Model: ${cost.model}. This reading costs about ${cost.cost < 0.01 ? 'less than $0.01' : `$${cost.cost.toFixed(2)}`}.`}</Muted>
              <Muted>{budgetLine(cost)}</Muted>
            </Stack>
          )}
          <Text weight="semibold">After that, the app watches this doc. Nobody is told until you post it.</Text>
        </Stack>
        <Buttons>
          <Button appearance="subtle" onClick={onClose}>Not Yet</Button>
          <Button appearance="primary" onClick={read}>Yes, Read It</Button>
        </Buttons>
      </Stack>
    );
  }

  if (step === 'reading') {
    return (
      <Stack space="space.300">
        <Heading size="medium">{`Reading "${view.title}" with AI`}</Heading>
        <Box xcss={waitBox}>
          <Stack space="space.200" alignInline="center">
            <Spinner size="large" label="Reading the doc with AI" />
            <Muted>This takes about a minute. Keep this window open.</Muted>
          </Stack>
        </Box>
      </Stack>
    );
  }

  if (step === 'budget') {
    return (
      <Notice look="warning" title="AI Budget Used Up" onClose={onClose}>
        {budgetText}
      </Notice>
    );
  }
  if (step === 'ai') {
    return (
      <Notice look="error" title="Couldn't Read This Doc" onClose={onClose} action={{ label: 'Try Again', onClick: read }}>
        The AI didn't answer. Nothing was saved.
      </Notice>
    );
  }
  if (step === 'none') {
    return (
      <Notice look="warning" title="No Functions Found" onClose={onClose} action={{ label: 'Read Again', onClick: read }}>
        The app read the page but found no function and the data it uses. If this page isn't a requirement spec, choose Not a Requirement Spec in Docs in This Space.
      </Notice>
    );
  }
  if (step === 'saved') {
    return (
      <Notice look="success" title="Saved. This Doc Is Ready." onClose={onClose}>
        The app now watches it for changes. The matrix on the app page shows what it learned.
      </Notice>
    );
  }

  // step === 'learned' (S-03): one block per function (Figma version 18).
  if (!fns) return null;
  const setRows = (k: number, rows: Learned['rows']) => setFns(fns.map((f, j) => (j === k ? { ...f, rows } : f)));
  const rowsOf = (f: Learned, k: number) =>
    f.rows.map((r, i) => ({
      key: `${r.entity}-${r.field}-${i}`,
      cells: [
        { key: 'table', content: <Text>{r.entity}</Text> },
        {
          key: 'field',
          // The Label names the letter box for screen readers; the other name is the doc's own words the AI linked.
          content: (
            <Stack space="space.025">
              <Label labelFor={`letter-${k}-${i}`}>{r.field || 'Not in the doc.'}</Label>
              {r.alias && <Muted>{`In this doc: "${r.alias}"`}</Muted>}
            </Stack>
          ),
        },
        {
          key: 'letter',
          content: (
            <Select
              inputId={`letter-${k}-${i}`}
              spacing="compact"
              isMulti
              options={letterOptions}
              value={letterOptions.filter((o) => r.letters.includes(o.value))}
              onChange={(os: (typeof letterOptions)[number][]) => setRows(k, f.rows.map((x, j) => (j === i ? { ...x, letters: (os ?? []).map((o) => o.value) } : x)))}
            />
          ),
        },
        {
          key: 'remove',
          content: (
            <Button appearance="subtle" spacing="compact" onClick={() => setRows(k, f.rows.filter((_, j) => j !== i))}>
              Remove
            </Button>
          ),
        },
      ],
    }));

  return (
    <Stack space="space.300">
      <Heading size="medium">What the App Learned</Heading>

      {fns.map((f, k) => (
        <Stack key={`${f.fn}-${k}`} space="space.100">
          <Inline space="space.100" alignBlock="baseline">
            <Heading size="small">{`Function: ${f.fn}`}</Heading>
            <AiTag>Learned by the AI</AiTag>
          </Inline>
          <Box xcss={tableEnd}>
            <DynamicTable
              head={{
                cells: [
                  { key: 'table', content: 'Table', width: 16 },
                  { key: 'field', content: 'Field', width: 21 },
                  { key: 'letter', content: 'What It Does', width: 45 },
                  { key: 'remove', content: '', width: 18 },
                ],
              }}
              rows={rowsOf(f, k)}
              rowsPerPage={20}
            />
          </Box>
          <Muted>{ticketLine(f.tickets)}</Muted>
        </Stack>
      ))}

      <Buttons>
        <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        <Button appearance="primary" isDisabled={saving || !fns.some((f) => f.rows.length)} onClick={save}>
          {saving ? 'Saving…' : 'Save What Was Learned'}
        </Button>
      </Buttons>
    </Stack>
  );
}
