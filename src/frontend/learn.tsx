// S-02 Ready Check and S-03 What the App Learned, inside the window under the page title.
import { useState } from 'react';
import { Box, Button, DynamicTable, Heading, Inline, List, ListItem, Select, Spinner, Stack, Text } from '@forge/react';
import { invoke } from '@forge/bridge';
import type { Learned, Letter, PageView } from '../types';
import { AiTag, budgetText, Buttons, Muted, Notice, tableEnd, verb, waitBox } from './ui';

type Step = 'ask' | 'reading' | 'learned' | 'saved' | 'budget' | 'ai' | 'none';
const letterOptions =(['C', 'R', 'U', 'D'] as Letter[]).map((l) => ({ label: verb[l], value: l }));

export function Learn({ view, onClose }: { view: PageView; onClose: () => void }) {
  const [step, setStep] = useState<Step>(view.flags.budgetUsed ? 'budget' : 'ask');
  const [learned, setLearned] = useState<Learned | null>(null);
  const [saving, setSaving] = useState(false);

  const read = async () => {
    setStep('reading');
    const res = (await invoke('readPage', { pageId: view.pageId })) as { learned?: Learned; error?: 'budget' | 'ai' | 'none' };
    if (res.error) return setStep(res.error);
    setLearned(res.learned ?? null);
    setStep('learned');
  };

  const save = async () => {
    if (!learned) return;
    setSaving(true);
    await invoke('saveLearned', { pageId: view.pageId, learned });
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
        The AI didn't answer. Nothing was saved or charged.
      </Notice>
    );
  }
  if (step === 'none') {
    return (
      <Notice look="warning" title="No Functions Found" onClose={onClose} action={{ label: 'Read Again', onClick: read }}>
        <Stack space="space.100">
          <Text>The app read the page but couldn't find a function and the data it uses. Docs work best when they:</Text>
          <List type="unordered">
            <ListItem>name each function in a heading,</ListItem>
            <ListItem>list the data in a table, one row per field.</ListItem>
          </List>
        </Stack>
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

  // step === 'learned' (S-03)
  if (!learned) return null;
  const rows = learned.rows.map((r, i) => ({
    key: `${r.entity}-${r.field}-${i}`,
    cells: [
      { key: 'table', content: <Text>{r.entity}</Text> },
      { key: 'field', content: <Text>{r.field}</Text> },
      {
        key: 'letter',
        content: (
          <Select
            inputId={`letter-${i}`}
            spacing="compact"
            isMulti
            options={letterOptions}
            value={letterOptions.filter((o) => r.letters.includes(o.value))}
            onChange={(os: (typeof letterOptions)[number][]) =>
              setLearned({ ...learned, rows: learned.rows.map((x, j) => (j === i ? { ...x, letters: (os ?? []).map((o) => o.value) } : x)) })
            }
          />
        ),
      },
      {
        key: 'remove',
        content: (
          <Button appearance="subtle" spacing="compact" onClick={() => setLearned({ ...learned, rows: learned.rows.filter((_, j) => j !== i) })}>
            Remove
          </Button>
        ),
      },
    ],
  }));

  return (
    <Stack space="space.300">
      <Heading size="medium">What the App Learned</Heading>

      <Stack space="space.100">
        <Inline space="space.100" alignBlock="baseline">
          <Heading size="small">{`Function: ${learned.fn}`}</Heading>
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
            rows={rows}
            rowsPerPage={20}
          />
        </Box>
      </Stack>

      <Muted>{`Linked ticket: ${learned.ticket ?? '—'}`}</Muted>

      <Buttons>
        <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        <Button appearance="primary" isDisabled={saving || learned.rows.length === 0} onClick={save}>
          {saving ? 'Saving…' : 'Save What Was Learned'}
        </Button>
      </Buttons>
    </Stack>
  );
}
