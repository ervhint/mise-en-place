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
import type { Affected, Draft, PageView, Person } from '../types';
import { buildComment, detailName, docOf, fnName } from '../comment';
import { AiTag, Buttons, KindTag, LetterTag, LinkButton, Muted, Notice, sources, sunken, tableEnd, verb, waitBox } from './ui';
import type { Source } from './ui';

type Phase = 'draft' | 'posting' | 'posted' | 'partial' | 'closed' | 'waiting';
// Names up to 3, then a count: "A, B, C and 2 more".
const names = (xs: string[]) => (xs.length > 3 ? `${xs.slice(0, 3).join(', ')} and ${xs.length - 3} more` : xs.join(', '));
const count = (n: number) => `${n} ${n === 1 ? 'Ticket' : 'Tickets'}`;
const FIRST = 5;
const GROUPED = 10; // from 11 people on, Who Is Informed shows two groups (Figma version 23, AC-6.2)
const indent = xcss({ paddingInlineStart: 'space.300' });
// A person's tickets: up to 2, then "and N more".
const ticketsText = (ts: string[]) => (ts.length > 2 ? `${ts.slice(0, 2).join(', ')} and ${ts.length - 2} more` : ts.join(', ')); // functions shown before "Show N More"
const fnRow = xcss({ paddingBlock: 'space.200' });
const divider = xcss({ height: '1px', backgroundColor: 'color.border' });
const groupGap = xcss({ paddingBlockStart: 'space.300' }); // keeps "Maybe Affected" apart from the group above
type Doc = React.ComponentProps<typeof AdfRenderer>['document'];

export function Review({ view, onClose }: { view: PageView; onClose: () => void }) {
  const draft = view.draft as Draft;
  const ctx = useProductContext();
  // Confluence's own compare view of the two versions: shows any kind of edit, nothing rebuilt here.
  const pageUrl = `${ctx?.siteUrl ?? ''}/wiki/pages/diffpagesbyversion.action?pageId=${view.pageId}&selectedPageVersions=${draft.page.fromVersion}&selectedPageVersions=${draft.page.toVersion}`;
  const assignees = draft.people.filter((p) => p.role === 'Assignee').map((p) => p.accountId);

  const [affected, setAffected] = useState<Affected[]>(draft.affected);
  const [source, setSource] = useState<Source>(null);
  const [note, setNote] = useState('');
  const [mentioned, setMentioned] = useState<string[]>(assignees);
  const [showComment, setShowComment] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [more, setMore] = useState<Record<string, boolean>>({}); // groups of people opened past the first 5
  const [added, setAdded] = useState<string[]>([]); // maybe-affected functions the BA chose to tell too
  const [allPlaces, setAllPlaces] = useState(false);
  // Reopened after a partial post: go straight back to it, so nothing is posted twice.
  const before = draft.posted ?? [];
  const [phase, setPhase] = useState<Phase>(before.length ? 'partial' : 'draft');
  const [result, setResult] = useState({ posted: before, failed: draft.affected.flatMap((a) => a.tickets).filter((k) => !before.includes(k)) });

  const maybe = draft.maybe ?? [];
  const places = draft.places;
  // Past the size limit the AI read only some of the docs: the line says how many (U10).
  const readLine = `The AI read ${draft.placesOf ? `${draft.placesRead} of the ${draft.placesOf}` : 'the'} ready docs of the functions affected. Fix these in Confluence; they are not posted to Jira.`;
  const step = places ? 1 : 0; // section 3 moves Why and Who Is Informed down one (Figma version 24)
  const told = [...affected, ...maybe.filter((m) => added.includes(m.id))];
  const toldTickets = [...new Set(told.flatMap((a) => a.tickets))].sort(); // ponytail: plain sort puts CLINIC-10 before CLINIC-2; fine for a list of keys
  const n = told.length;
  const people = draft.people.filter((p) => p.tickets.some((t) => toldTickets.includes(t)));
  const why = [source?.label, note.trim()].filter(Boolean).join('. ');
  const tickedPeople = people.filter((p) => mentioned.includes(p.accountId));
  const mentionsFor = (a: Affected) => tickedPeople.filter((p) => p.tickets.some((t) => a.tickets.includes(t)));
  // The preview is the real comment (AC-6.3): the same buildComment the post uses.
  const commentFor = (a: Affected) => buildComment({ draft, a, others: told.filter((o) => o.id !== a.id), why, mentions: mentionsFor(a), pageUrl, waiting: draft.waiting?.[docOf(a)] }) as unknown as Doc;
  const tagged = tickedPeople.map((p) => p.name);
  const person = (p: Person) => (
    <Checkbox
      key={p.accountId}
      label={`${p.name} (${p.role}, ${ticketsText(p.tickets)})`}
      isChecked={mentioned.includes(p.accountId)}
      onChange={() => setMentioned((m) => (m.includes(p.accountId) ? m.filter((x) => x !== p.accountId) : [...m, p.accountId]))}
    />
  );

  const post = async (keys: string[]) => {
    setPhase('posting');
    let res: { posted: string[]; failed: string[] };
    try {
      res = (await invoke('postDraft', { pageId: view.pageId, keys, told: told.map((a) => a.id), mentions: tickedPeople, all: toldTickets, why, pageUrl })) as typeof res;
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
        <Heading size="medium">{`Posting on ${count(toldTickets.length)}…`}</Heading>
        <Box xcss={waitBox}><ProgressBar isIndeterminate ariaLabel="Posting" /></Box>
      </Stack>
    );
  }
  if (phase === 'posted' || phase === 'partial') {
    const failedKey = result.failed[0];
    const sample = told.find((a) => a.tickets.includes(failedKey ?? result.posted[0])) ?? told[0];
    const notPosted = (a: Affected) => a.tickets.some((t) => result.failed.includes(t));
    return (
      <Stack space="space.300">
        {phase === 'posted' ? (
          <SectionMessage appearance="success" title={`Posted on ${count(toldTickets.length)}`}>
            <Text>{`${names(toldTickets)}. Jira notified the people you picked, and the matrix learned the change.`}</Text>
          </SectionMessage>
        ) : (
          <SectionMessage appearance="warning" title={`Posted on ${result.posted.length} of ${count(toldTickets.length)}`}>
            <Text>{`${names(result.failed)} failed: Jira didn't answer. The others are done, and nothing was posted twice.`}</Text>
          </SectionMessage>
        )}
        <Stack space="space.050">
          {told.map((a) => (
            <Inline key={a.id} space="space.100" alignBlock="baseline">
              <Lozenge appearance={notPosted(a) ? 'removed' : 'success'}>{notPosted(a) ? 'Not Posted' : 'Posted'}</Lozenge>
              <Text>{fnName(a)}</Text>
            </Inline>
          ))}
        </Stack>
        {sample && (
          <Stack space="space.100">
            <Heading size="xsmall">{failedKey ? `The Comment Waiting for ${failedKey}` : `The Comment on ${sample.tickets[0] ?? sample.fn}`}</Heading>
            <Box xcss={sunken}>
              <AdfRenderer document={commentFor(sample)} />
            </Box>
          </Stack>
        )}
        <Buttons>
          {phase === 'partial' ? (
            <>
              <Button appearance="subtle" onClick={onClose}>Close and Try Later</Button>
              <Button appearance="primary" onClick={() => post(result.failed)}>
                {`Try Again on ${names(result.failed)}`}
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
  const detailRows = change.details.map((d, i) => ({
    key: String(i),
    cells: [
      { key: 'what', content: <Inline space="space.100" alignBlock="baseline"><KindTag kind={d.kind} /><Text weight="semibold">{detailName(d)}</Text></Inline> },
      { key: 'before', content: <Text color="color.text.subtle">{d.before || '—'}</Text> },
      { key: 'after', content: <Text>{d.after || '—'}</Text> },
    ],
  }));
  const fnRowView = (a: Affected, action: React.ReactNode) => (
    <Stack key={a.id} space="space.0">
      <Box xcss={fnRow}>
        <Stack space="space.0">
          <Inline spread="space-between" alignBlock="baseline" space="space.100">
            <Inline space="space.100" alignBlock="baseline" shouldWrap>
              <Text weight="semibold">{a.fn}</Text>
              {docOf(a) !== view.pageId && <Lozenge appearance="inprogress">From Another Doc</Lozenge>}
              {a.tickets.length > 0 && <Muted>{a.tickets.join(', ')}</Muted>}
              {a.letters.map((l) => <LetterTag key={l} letter={l} />)}
              <Text color="color.text.subtle">
                {a.uses ?? [a.letters.map((l) => verb[l]).join(', '), a.data, a.alias && `(called "${a.alias}")`].filter(Boolean).join(' ')}
              </Text>
            </Inline>
            {action}
          </Inline>
          {docOf(a) !== view.pageId && (
            // one Text, so "In" and the doc's name share one size and one line
            <Text color="color.text.subtle">
              In <Link href={`${ctx?.siteUrl ?? ''}/wiki/pages/viewpage.action?pageId=${docOf(a)}`} openNewTab>{draft.docTitles?.[docOf(a)] ?? 'another doc'}</Link>
            </Text>
          )}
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
        fnRowView(a, <Button appearance="subtle" spacing="compact" onClick={() => setAffected((x) => x.filter((y) => y.id !== a.id))}>Remove</Button>),
      )}
    </Stack>
  );
  const maybeList = (
    <Stack space="space.0">
      <Box xcss={divider} />
      {maybe.map((a) =>
        fnRowView(
          a,
          added.includes(a.id) ? (
            <Button appearance="subtle" spacing="compact" onClick={() => setAdded((x) => x.filter((k) => k !== a.id))}>Remove</Button>
          ) : (
            <Button appearance="primary" spacing="compact" onClick={() => setAdded((x) => [...x, a.id])}>Add</Button>
          ),
        ),
      )}
    </Stack>
  );

  return (
    <Stack space="space.400">
      <Stack space="space.100">
        <Heading size="medium">See the Change</Heading>
        <Muted>{`${page.title}, version ${page.fromVersion} → ${page.toVersion}, edited by ${page.editedBy}, ${new Date(page.editedAt).toLocaleString()}. Nobody is told until you decide.`}</Muted>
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

          {places && (
            <Stack space="space.150">
              <Inline space="space.100" alignBlock="baseline" shouldWrap>
                <Heading size="medium">{`3. Other Docs That Still Say the Old Thing (${places.length})`}</Heading>
                <AiTag>Found by the AI</AiTag>
              </Inline>
              {places.length > 0 ? (
                <Stack space="space.100">
                  <Muted>{readLine}</Muted>
                  <Stack space="space.0">
                    <Box xcss={divider} />
                    {(allPlaces ? places : places.slice(0, FIRST)).map((p, i) => (
                      <Stack key={i} space="space.0">
                        <Box xcss={fnRow}>
                          <Stack space="space.0">
                            <Inline space="space.100" alignBlock="baseline" shouldWrap>
                              <Link href={`${ctx?.siteUrl ?? ''}/wiki/pages/viewpage.action?pageId=${p.pageId}`} openNewTab>{p.title}</Link>
                              <Text color="color.text.subtle">{p.where}</Text>
                            </Inline>
                            <Text>{`Says: "${p.says}"`}</Text>
                            <Text color="color.text.subtle">{`Suggested fix: ${p.fix}`}</Text>
                          </Stack>
                        </Box>
                        <Box xcss={divider} />
                      </Stack>
                    ))}
                  </Stack>
                  {places.length > FIRST && !allPlaces && (
                    <Inline>
                      <Button appearance="subtle" onClick={() => setAllPlaces(true)}>{`Show ${places.length - FIRST} More`}</Button>
                    </Inline>
                  )}
                </Stack>
              ) : (
                <Stack space="space.100">
                  {draft.placesOf && <Muted>{readLine}</Muted>}
                  <Text>No other ready doc still says the old thing.</Text>
                </Stack>
              )}
            </Stack>
          )}

          <Stack space="space.150">
            <Heading size="medium">{`${3 + step}. Why (Optional)`}</Heading>
            <Muted>It helps the team understand the change. You can leave it empty.</Muted>
            <Stack space="space.050">
              <Label labelFor="source">Where It Came From</Label>
              <Select inputId="source" options={sources} value={source} onChange={(o: Source) => setSource(o)} placeholder="Pick One" isClearable />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="note">Note</Label>
              <Textfield id="note" placeholder="What led to this change" defaultValue="" onChange={(e) => setNote(e.target.value)} />
            </Stack>
          </Stack>

          <Stack space="space.150">
            <Heading size="medium">{`${4 + step}. Who Is Informed`}</Heading>
            <Muted>Assignees get an @mention. Tick a watcher only if they need to act.</Muted>
            {toldTickets.length > 0 && people.length === 0 && <Text>No one is assigned to or watching these tickets.</Text>}
            {people.length <= GROUPED ? people.map(person) : (
              <Stack space="space.150">
                <Inline space="space.150" alignBlock="baseline">
                  <Text weight="semibold">{`${people.length} people on ${toldTickets.length} ${toldTickets.length === 1 ? 'ticket' : 'tickets'}. ${tickedPeople.length} are ticked.`}</Text>
                  <LinkButton onClick={() => setMentioned([])}>Untick All</LinkButton>
                </Inline>
                {(['Assignee', 'Watcher'] as const).map((role) => {
                  const group = people.filter((p) => p.role === role);
                  if (!group.length) return null;
                  const ids = group.map((p) => p.accountId);
                  const all = ids.every((id) => mentioned.includes(id));
                  const shown = more[role] ? group : group.slice(0, FIRST);
                  return (
                    <Stack key={role} space="space.100">
                      <Inline space="space.100" alignBlock="center">
                        <Checkbox
                          label={`${role}s (${group.length})`}
                          isChecked={all}
                          onChange={() => setMentioned((m) => (all ? m.filter((x) => !ids.includes(x)) : [...new Set([...m, ...ids])]))}
                        />
                        <Muted>{role === 'Assignee' ? 'They get an @mention' : 'Tick only those who need to act'}</Muted>
                      </Inline>
                      <Box xcss={indent}>
                        <Stack space="space.050">
                          {shown.map(person)}
                          {group.length > FIRST && !more[role] && (
                            <Inline><Button appearance="subtle" onClick={() => setMore((x) => ({ ...x, [role]: true }))}>{`Show ${group.length - FIRST} More`}</Button></Inline>
                          )}
                        </Stack>
                      </Box>
                    </Stack>
                  );
                })}
              </Stack>
            )}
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
          {n > 0 && toldTickets.length > 0 && (
            <Text>
              {`Posting adds a comment to ${names(toldTickets)}${tagged.length ? `, and tags ${names(tagged)}` : ''}.`}
            </Text>
          )}
          {/* no ticket to post to (8 Dec, Laras OK'd the words): say so, instead of "Posting adds a comment to ." */}
          {n > 0 && toldTickets.length === 0 && (
            <Text>None of these functions has a Jira ticket yet, so there is nobody to tell. Link a ticket in the doc, or choose Tell Nobody.</Text>
          )}
          <Buttons>
            <Button appearance="subtle" onClick={() => finish('closed')}>Tell Nobody</Button>
            <Button appearance="subtle" onClick={() => finish('waiting')}>Decide Later</Button>
            <Button appearance="primary" isDisabled={toldTickets.length === 0} onClick={() => post(toldTickets)}>
              {`Post to ${toldTickets.length} Jira ${toldTickets.length === 1 ? 'Ticket' : 'Tickets'}`}
            </Button>
          </Buttons>
        </Stack>
    </Stack>
  );
}
