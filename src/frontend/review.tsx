// S-04 Review (the hero view), Sample 07 "Research Mix" picked at G3, and S-06: the comment each ticket gets.
// Order: what changed → functions affected → why (optional) → who is informed → one example comment → decision.
import React, { useState } from 'react';
import {
  AdfRenderer,
  Box,
  Button,
  Checkbox,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Link,
  Lozenge,
  SectionMessage,
  Select,
  ProgressBar,
  Stack,
  Text,
  Textfield,
  useProductContext,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import type { Affected, Draft, PageView } from '../types';
import { buildComment } from '../comment';
import { AiTag, Buttons, KindTag, LetterTag, Muted, Notice, sources, sunken, tableEnd, ticketWord, verb, waitBox } from './ui';
import type { Source } from './ui';

type Phase = 'draft' | 'posting' | 'posted' | 'partial' | 'closed' | 'waiting';
const FIRST = 5; // functions shown before "Show N More"
const fnRow = xcss({ paddingBlock: 'space.200' });
const divider = xcss({ height: '1px', backgroundColor: 'color.border' });
const groupGap = xcss({ paddingBlockStart: 'space.300' }); // keeps "Maybe Affected" apart from the group above
// "A", "A and B", "A, B and C"
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
// Names when there are a few, a count when there are many.
const fewOrCount = (xs: string[], one: string, many: string) => (xs.length <= 3 ? listOf(xs) : `${xs.length} ${xs.length === 1 ? one : many}`);
type Doc = React.ComponentProps<typeof AdfRenderer>['document'];

export function Review({ view, onClose }: { view: PageView; onClose: () => void }) {
  const draft = view.draft as Draft;
  const ctx = useProductContext();
  // Confluence's own compare view of the two versions: shows any kind of edit, nothing rebuilt here.
  const pageUrl = `${ctx?.siteUrl ?? ''}/wiki/pages/diffpagesbyversion.action?pageId=${view.pageId}&selectedPageVersions=${draft.page.fromVersion}&selectedPageVersions=${draft.page.toVersion}`;
  const assignees = draft.people.filter((p) => p.role === 'Assignee').map((p) => p.name);

  const [affected, setAffected] = useState<Affected[]>(draft.affected);
  const [source, setSource] = useState<Source>(null);
  const [note, setNote] = useState('');
  const [mentioned, setMentioned] = useState<string[]>(assignees);
  const [showComment, setShowComment] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [added, setAdded] = useState<string[]>([]); // maybe-affected functions the BA chose to tell too
  // Reopened after a partial post: go straight back to it, so nothing is posted twice.
  const before = draft.posted ?? [];
  const [phase, setPhase] = useState<Phase>(before.length ? 'partial' : 'draft');
  const [result, setResult] = useState({ posted: before, failed: draft.affected.map((a) => a.key).filter((k) => !before.includes(k)) });
  const [attempt, setAttempt] = useState(1);

  const maybe = draft.maybe ?? [];
  const told = [...affected, ...maybe.filter((m) => added.includes(m.key))];
  const n = told.length;
  const people = draft.people.filter((p) => p.tickets.some((t) => told.some((a) => a.key === t)));
  const why = [source?.label, note.trim()].filter(Boolean).join('. ');
  const mentionsFor = (key: string) => people.filter((p) => mentioned.includes(p.name) && p.tickets.includes(key)).map((p) => p.name);
  const commentFor = (a: Affected) =>
    buildComment({ draft, a, others: told.filter((o) => o.key !== a.key), why, mentions: mentionsFor(a.key), pageUrl }) as unknown as Doc;
  const tagged = people.filter((p) => mentioned.includes(p.name)).map((p) => p.name);

  const post = async (keys: string[], tryNo: number) => {
    setPhase('posting');
    let res: { posted: string[]; failed: string[] };
    try {
      res = (await invoke('postDraft', { pageId: view.pageId, keys, attempt: tryNo, all: told.map((a) => a.key), why })) as typeof res;
    } catch {
      res = { posted: [], failed: keys }; // the call itself failed or timed out: nothing new was posted
    }
    setResult((r) => ({ posted: [...new Set([...r.posted, ...res.posted])], failed: res.failed }));
    setPhase(res.failed.length ? 'partial' : 'posted');
  };
  const finish = async (outcome: 'closed' | 'waiting') => {
    await invoke('closeDraft', { pageId: view.pageId, outcome });
    setPhase(outcome);
  };

  // ---- After the decision ----
  if (phase === 'posting') {
    return (
      <Stack space="space.200">
        <Heading size="medium">{`Posting on ${n} ${ticketWord(n)}…`}</Heading>
        <Box xcss={waitBox}><ProgressBar isIndeterminate ariaLabel="Posting" /></Box>
      </Stack>
    );
  }
  if (phase === 'posted' || phase === 'partial') {
    const failedKey = result.failed[0];
    const sample = told.find((a) => a.key === (failedKey ?? result.posted[0])) ?? told[0];
    return (
      <Stack space="space.300">
        {phase === 'posted' ? (
          <SectionMessage appearance="success" title={`Posted on ${result.posted.length} ${ticketWord(result.posted.length)}`}>
            <Text>{`${result.posted.join(', ')}. Jira notified the people you picked, and the matrix learned the change.`}</Text>
          </SectionMessage>
        ) : (
          <SectionMessage appearance="warning" title={`Posted on ${result.posted.length} of ${n} Tickets`}>
            <Text>{`${result.failed.join(', ')} failed: Jira didn't answer. The others are done, and nothing was posted twice.`}</Text>
          </SectionMessage>
        )}
        <Stack space="space.050">
          {told.map((a) => (
            <Inline key={a.key} space="space.100" alignBlock="baseline">
              <Lozenge appearance={result.failed.includes(a.key) ? 'removed' : 'success'}>{result.failed.includes(a.key) ? 'Not Posted' : 'Posted'}</Lozenge>
              <Text>{`${a.key} ${a.fn}`}</Text>
            </Inline>
          ))}
        </Stack>
        {sample && (
          <Stack space="space.100">
            <Heading size="xsmall">{failedKey ? `The Comment Waiting for ${sample.key}` : `The Comment on ${sample.key}`}</Heading>
            <Box xcss={sunken}>
              <AdfRenderer document={commentFor(sample)} />
            </Box>
          </Stack>
        )}
        <Buttons>
          {phase === 'partial' ? (
            <>
              <Button appearance="subtle" onClick={onClose}>Close and Try Later</Button>
              <Button appearance="primary" onClick={() => { setAttempt(attempt + 1); post(result.failed, attempt + 1); }}>
                {`Try Again on ${result.failed.join(', ')}`}
              </Button>
            </>
          ) : (
            <Button appearance="primary" onClick={onClose}>Close</Button>
          )}
        </Buttons>
      </Stack>
    );
  }
  if (phase === 'closed' || phase === 'waiting') {
    return (
      <Notice look="information" title={phase === 'closed' ? 'Closed, Nobody Told' : 'Kept for Later'} onClose={onClose}>
        {phase === 'closed'
          ? 'Nobody was told. The edit is in the change log, and the app keeps watching this doc.'
          : 'The draft waits in Docs in This Space. Nobody is told until you post it.'}
      </Notice>
    );
  }

  // ---- The draft ----
  const { change, page } = draft;
  const detailRows = change.details.map((d) => ({
    key: d.item,
    cells: [
      { key: 'what', content: <Inline space="space.100" alignBlock="baseline"><KindTag kind={d.kind} /><Text weight="semibold">{d.item}</Text></Inline> },
      { key: 'before', content: <Text color="color.text.subtle">{d.before}</Text> },
      { key: 'after', content: <Text>{d.after}</Text> },
    ],
  }));
  const fnRowView = (a: Affected, action: React.ReactNode) => (
    <Stack key={a.key} space="space.0">
      <Box xcss={fnRow}>
        <Stack space="space.0">
          <Inline spread="space-between" alignBlock="baseline" space="space.100">
            <Inline space="space.100" alignBlock="baseline" shouldWrap>
              <Text weight="semibold">{a.fn}</Text>
              <Muted>{a.key}</Muted>
              <LetterTag letter={a.letter} />
              <Text color="color.text.subtle">
                {a.uses ?? [verb[a.letter], a.data, a.alias && `(called "${a.alias}")`].filter(Boolean).join(' ')}
              </Text>
            </Inline>
            {action}
          </Inline>
          <Text>{a.line}</Text>
          <Text color="color.text.subtle">{`Check: ${a.check}`}</Text>
        </Stack>
      </Box>
      <Box xcss={divider} />
    </Stack>
  );
  const visible = showAll ? affected : affected.slice(0, FIRST);
  const fnList = (
    <Stack space="space.0">
      <Box xcss={divider} />
      {visible.map((a) =>
        fnRowView(a, <Button appearance="subtle" spacing="compact" onClick={() => setAffected((x) => x.filter((y) => y.key !== a.key))}>Remove</Button>),
      )}
    </Stack>
  );
  const maybeList = (
    <Stack space="space.0">
      <Box xcss={divider} />
      {maybe.map((a) =>
        fnRowView(
          a,
          added.includes(a.key) ? (
            <Button appearance="subtle" spacing="compact" onClick={() => setAdded((x) => x.filter((k) => k !== a.key))}>Remove</Button>
          ) : (
            <Button appearance="primary" spacing="compact" onClick={() => setAdded((x) => [...x, a.key])}>Add</Button>
          ),
        ),
      )}
    </Stack>
  );

  return (
    <Stack space="space.400">
      <Stack space="space.100">
        <Heading size="medium">See the Change</Heading>
        <Muted>{`${page.title}, version ${page.fromVersion} → ${page.toVersion}, edited by ${page.editedBy}, ${page.editedAt}. Nobody is told until you decide.`}</Muted>
      </Stack>

      <Stack space="space.150">
        <Heading size="medium">1. What Changed</Heading>
        <Inline space="space.100" alignBlock="baseline" shouldWrap>
          <Text weight="semibold">{draft.headline}</Text>
          <AiTag>Written by the AI</AiTag>
        </Inline>
        <Box xcss={tableEnd}>
          <DynamicTable
            head={{ cells: [{ key: 'what', content: 'What' }, { key: 'before', content: 'Before' }, { key: 'after', content: 'After' }] }}
            rows={detailRows}
            rowsPerPage={10}
          />
        </Box>
        <Text><Link href={pageUrl} openNewTab>Show the Change on the Page</Link></Text>
      </Stack>

      <>
          <Stack space="space.150">
            <Heading size="medium">{`2. Functions Affected (${affected.length})`}</Heading>
            {affected.length > 0 ? (
              <Stack space="space.100">
                {fnList}
                {affected.length > FIRST && !showAll && (
                  <Inline>
                    <Button appearance="subtle" onClick={() => setShowAll(true)}>{`Show ${affected.length - FIRST} More`}</Button>
                  </Inline>
                )}
              </Stack>
            ) : null}
            {maybe.length > 0 && (
              <Box xcss={groupGap}>
              <Stack space="space.100">
                <Inline space="space.100" alignBlock="baseline">
                  <Heading size="small">{`Maybe Affected (${maybe.length})`}</Heading>
                  <AiTag>The AI's Guess</AiTag>
                </Inline>
                {maybeList}
              </Stack>
              </Box>
            )}
            {n === 0 && (
              <Box xcss={sunken}><Text>There is nothing to post. Choose Tell Nobody, or Decide Later.</Text></Box>
            )}
          </Stack>

          <Stack space="space.150">
            <Heading size="medium">3. Why (Optional)</Heading>
            <Muted>It helps the team understand the change. You can leave it empty.</Muted>
            <Stack space="space.050">
              <Label labelFor="source">Where It Came From</Label>
              <Select inputId="source" options={sources} value={source} onChange={(o: Source) => setSource(o)} placeholder="Pick One" isClearable />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="note">Note</Label>
              <Textfield id="note" placeholder="For example: found while testing the form" defaultValue="" onChange={(e) => setNote(e.target.value)} />
            </Stack>
          </Stack>

          <Stack space="space.150">
            <Heading size="medium">4. Who Is Informed</Heading>
            <Muted>Assignees get an @mention. Tick a watcher only if they need to act.</Muted>
            {people.map((p) => (
              <Checkbox
                key={p.name}
                label={`${p.name} (${p.role}, ${p.tickets.join(', ')})`}
                isChecked={mentioned.includes(p.name)}
                onChange={() => setMentioned((m) => (m.includes(p.name) ? m.filter((x) => x !== p.name) : [...m, p.name]))}
              />
            ))}
          </Stack>

          {n > 0 && (
            <Stack space="space.100">
              <Inline>
                <Button appearance="subtle" onClick={() => setShowComment(!showComment)}>{showComment ? 'Hide the Example Comment' : 'See an Example Comment'}</Button>
              </Inline>
              {showComment && (
                <Box xcss={sunken}>
                  <AdfRenderer document={commentFor(told[0])} />
                </Box>
              )}
            </Stack>
          )}
      </>

        <Stack space="space.150">
          {n > 0 && (
            <Text>
              {`Posting adds a comment to ${fewOrCount(told.map((a) => a.key), 'Jira ticket', 'Jira tickets')}${tagged.length ? `, and tags ${fewOrCount(tagged, 'person', 'people')}` : ''}.`}
            </Text>
          )}
          <Buttons>
            <Button appearance="subtle" onClick={() => finish('closed')}>Tell Nobody</Button>
            <Button appearance="subtle" onClick={() => finish('waiting')}>Decide Later</Button>
            <Button appearance="primary" isDisabled={n === 0} onClick={() => post(told.map((a) => a.key), attempt)}>
              {`Post to ${n} Jira ${ticketWord(n)}`}
            </Button>
          </Buttons>
        </Stack>
    </Stack>
  );
}
