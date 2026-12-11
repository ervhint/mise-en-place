// S-05 App page (confluence:spacePage): the AI budget, then a menu inside the app. Docs in This Space lists every page
// and marks docs as ready, and Questions From the AI tracks what the docs don't say yet; What the App Has Learned has the CRUD matrix, data dictionary, function list, light
// traceability, CRUD check and change log; Try It has Get Started (and Reset Everything, in development only).
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  List,
  ListItem,
  Strong,
  Heading,
  Icon,
  Inline,
  Label,
  Link,
  Lozenge,
  Modal,
  ModalBody,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  Pressable,
  ProgressBar,
  SectionMessage,
  Badge,
  Select,
  Spinner,
  Stack,
  Text,
  Form,
  useForm,
  TextArea,
  Textfield,
  useProductContext,
  xcss,
} from '@forge/react';
import { invoke, router, view as bridgeView } from '@forge/bridge';
import { stateText } from '../types';
import type { AskedQuestion, FnRow, Letter, PageState, SpaceView } from '../types';
import { AiTag, budgetLine, budgetText, Buttons, card, Letters, LinkButton, Muted, page, SideMenu, StateTag, sunken, usd } from './ui';
import { PageWindow } from './window';
import { NEW_JIRA, SAMPLE, SAMPLE_EDIT } from '../sample';

const narrow = xcss({ maxWidth: '320px' });
const tabBody = xcss({ paddingTop: 'space.200' });
const narrowSearch = xcss({ width: '320px' });
const narrowStatus = xcss({ width: '240px' });
const jiraPick = xcss({ width: '360px' }); // fits "New Jira Space: Mise en Place Sample"
const moreTop = xcss({ paddingBlockStart: 'space.300' }); // What Else to Try starts a new part of the page
const stepNow = xcss({ padding: 'space.200', borderColor: 'color.border.selected', borderWidth: 'border.width', borderStyle: 'solid', borderRadius: 'radius.medium', backgroundColor: 'color.background.selected' });
const menuCol = xcss({ width: '200px', minWidth: '200px' });
const viewCol = xcss({ flexGrow: 1, minWidth: '0', overflowX: 'auto' });
const closeIcon = xcss({ padding: 'space.050', borderRadius: 'radius.small', ':hover': { backgroundColor: 'color.background.neutral.subtle.hovered' } });
// UI Kit's modal body has no bottom padding; 24px matches the other windows.
const bottomSpace = xcss({ paddingBlockEnd: 'space.300' });

const DOCS = 'Docs in This Space';
const QUESTIONS = 'Questions From the AI';
const START = 'Get Started';
const CHANGES = 'Changes to Review';
const USAGE = 'AI Usage';
const LEARNED = ['CRUD Matrix', 'Data Dictionary', 'Function List', 'Traceability', 'CRUD Check', 'Change Log'];
const menuGroups = [
  { title: 'Changes', items: [CHANGES, 'Change Log', USAGE] },
  { title: 'Docs', items: [DOCS, QUESTIONS] },
  { title: 'How It Knows', items: LEARNED.filter((x) => x !== 'Change Log') },
  { title: 'Try It', items: [START] },
];
type Doc = { pageId: string; title: string; state: PageState; notReq: boolean };
const COLS = 10; // tables shown at once in the CRUD Matrix
const actions = ['Ask the Client', 'Known, Not Written Yet', 'Comes in a Later Doc', 'Not Needed'].map((a) => ({ label: a, value: a }));
// Rule 27: dates show as placeholders in the prototype.
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—');
const FieldTitle = ({ children }: { children: string }) => <Text size="small" weight="semibold" color="color.text.subtle">{children}</Text>;
type Pick = { label: string; value: string };


// What a tab says when there isn't enough learned yet.
const NotYet = ({ title, children }: { title: string; children: string }) => (
  <Box xcss={card}>
    <Stack space="space.100">
      <Heading size="small">{title}</Heading>
      <Text>{children}</Text>
    </Stack>
  </Box>
);

const startHint = "Mark a doc as ready when it's done.";


// Column titles, with optional widths in % so IDs and names don't break mid-word.
// A column title can carry the purple AI tag (e.g. "What It Does" learned by the AI).
const table = (cols: string[], widths?: number[], tags: Record<string, string> = {}) => ({
  cells: cols.map((c, i) => ({
    key: c,
    content: tags[c] ? <Inline space="space.100" alignBlock="baseline" shouldWrap><Text weight="medium" size="small">{c}</Text><AiTag>{tags[c]}</AiTag></Inline> : c,
    width: widths?.[i],
  })),
});

// The client's answer box: a UI Kit form, so Save reads the text at the moment it's clicked (a typed value reaches the
// app's own state a moment late). A fresh form each time the window opens.
const AnswerForm = ({ busy, onCancel, onSave }: { busy: boolean; onCancel: () => void; onSave: (answer: string) => void }) => {
  const { register, handleSubmit, getFieldId } = useForm<{ answer: string }>();
  const [typed, setTyped] = useState(false);
  const field = register('answer');
  return (
    <Form onSubmit={handleSubmit(({ answer }) => answer?.trim() && onSave(answer.trim()))}>
      <Stack space="space.400">
        <Stack space="space.050">
          <Label labelFor={getFieldId('answer')}>Client's Answer</Label>
          <TextArea {...field} minimumRows={6} placeholder="Type the client's answer" onChange={(e) => { field.onChange(e); setTyped(!!e.target.value.trim()); }} />
        </Stack>
        <Buttons>
          <Button appearance="subtle" onClick={onCancel}>Cancel</Button>
          <Button type="submit" appearance="primary" isDisabled={busy || !typed}>Save</Button>
        </Buttons>
      </Stack>
    </Form>
  );
};

// The production install link (README, Devpost); never regenerate it, that turns this one off.
const INSTALL = 'https://developer.atlassian.com/console/install/69aa4cf1-a004-42d8-a189-364a12496433?signature=AYABeMjhAeofbegUJyBPCs5OjWYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBBKB3gVOzk3KP4YLEGWG81AAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDEgO79FI6d3sfJgxuAIBEIA7xbt1QFZQ5Z6i9UlROiNXkAzh%2Bw9LSNmaFrakhg8iJAVE2Nhm1NxPpz8TN2Zn5Itnmg99vSeXPNn6tLsAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGJ%2BqfTaIGyvxitdTsej%2Bp1AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMqzrFM7uw4nk7iKWXAgEQgDufFjLRWbEV1f09vh3KntRGS%2F8UG56bj2oLyEn1RKickZCNz%2B4uf%2Bo10IiQ9w%2Bv1ljvLIK55QJt8A7YaAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWa%2BXAyAGy1URrLn3mOPBEwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwYnHAsXcUVjxIV3P4CARCAO1KrYUiWZCtCS4nTCD3Sd3jx14X%2FdVrnY8omeL0tZ8Fs8sMtvCVc86nywpDVWXY5hFiuwiosrrNNrWleAgAAAAAMAAAQAAAAAAAAAAAAAAAAABCokd2ubm71TcsvxIh7Vu3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK6MLl1ZwvQNF4Vzy9Ly%2BAivVy5CPY0KxI2gdd%2FPpoJuNTmuPgyU1%2BPpuIm1Qb2uVwGV%2BXt4kFx3WYIqUrkMg0JFkY%3D&product=confluence&product=jira';

const App = () => {
  const ctx = useProductContext();
  const site = ctx?.siteUrl ?? '';
  const spaceKey = (ctx?.extension as { space?: { key?: string } } | undefined)?.space?.key ?? '';
  const [view, setView] = useState<SpaceView | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const newJira = { label: 'New Jira Space: Mise en Place Sample', value: NEW_JIRA };
  const [jira, setJira] = useState<Pick | null>(newJira);
  const [noNewSpace, setNoNewSpace] = useState(false); // Jira refused to create it (not a Jira admin): pick one instead
  const [projects, setProjects] = useState<Pick[] | null>(null); // null = still asking Jira
  const [projectsFailed, setProjectsFailed] = useState(false);
  const [sampleError, setSampleError] = useState('');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [menuPick, setMenu] = useState<string | null>(null); // null: Get Started until a doc is learned, else Docs in This Space
  const [colPage, setColPage] = useState(0);
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [docsFailed, setDocsFailed] = useState(false);
  const [find, setFind] = useState('');
  const [status, setStatus] = useState('all');
  const [openDoc, setOpenDoc] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [qFind, setQFind] = useState('');
  const [answering, setAnswering] = useState<AskedQuestion | null>(null);
  const [seeing, setSeeing] = useState<AskedQuestion | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sawComment, setSawComment] = useState(false); // step 5: ticks at once on the click; the saved one comes with the next load

  const refresh = () =>
    invoke<SpaceView>('getSpaceView')
      .then((v) => setView(v as SpaceView))
      .catch(() => setFailed(!view)); // a later reload that fails keeps what is on screen
  // While an edit is being checked, ask again every 3 seconds, so the row becomes the change (or Couldn't Check the Edit) by itself.
  // Same while Get Started waits for the step 3 edit, which is made in another tab: the step ticks without a page reload.
  const waitingForEdit = menuPick === START && !!view?.functions.some((f) => f.state === 'ready') && !view.changeLog.length && !view.changes.length;
  useEffect(() => {
    if (!waitingForEdit && !view?.changes.some((c) => c.state === 'review' && !c.headline)) return;
    const t = setTimeout(refresh, 3000);
    return () => clearTimeout(t);
  }, [view]);
  const loadDocs = () =>
    invoke<Doc[]>('listDocs')
      .then((d) => setDocs(d as Doc[]))
      .catch(() => setDocsFailed(!docs));
  // A menu click shows the item at once and loads the latest behind it: Docs in This Space first (it finds an edit whose
  // event never came), then the rest. So an edit made in another tab shows without reloading the page.
  const pick = (item: string) => {
    setMenu(item);
    loadDocs().then(refresh);
  };
  useEffect(() => {
    refresh();
    loadDocs();
    invoke<{ key: string; name: string }[]>('listJiraProjects')
      .then((list) => {
        const opts = (list as { key: string; name: string }[]).map((p) => ({ label: `${p.key} (${p.name})`, value: p.key }));
        setProjects(opts);
      })
      .catch(() => setProjectsFailed(true));
    // "Open This Doc in Mise en Place" links to .../mise-en-place/doc/<page id>: show that doc.
    bridgeView.createHistory().then((h) => {
      const m = h.location.pathname.match(/\/doc\/(\d+)/);
      if (m) setFocus(m[1]);
    });
  }, []);

  const closeDoc = () => {
    setOpenDoc(null);
    refresh();
    loadDocs();
  };

  const call = async (fn: string, payload?: object) => {
    setBusy(true);
    await invoke(fn, payload);
    await refresh();
    setBusy(false);
  };

  const loadSample = async () => {
    setLoading(true);
    setSampleError('');
    try {
      const r = (await invoke('loadSampleData', { project: jira?.value })) as { error?: string; noNewSpace?: boolean };
      setSampleError(r.error ?? '');
      if (r.noNewSpace) {
        setNoNewSpace(true);
        setJira(null);
      }
    } catch {
      setSampleError("Couldn't reach Jira or Confluence");
    }
    setLoading(false);
    refresh();
    loadDocs();
  };

  if (failed) {
    return (
      <SectionMessage appearance="error" title="Couldn't Load Mise en Place">
        <Text>Reload the page to try again.</Text>
      </SectionMessage>
    );
  }
  if (!view) return <Spinner label="Loading Mise en Place" />;

  const { budget } = view;
  const menu = menuPick ?? (focus ? DOCS : view.matrix.fns.length ? CHANGES : START);

  const link = (path: string, text: string) => <Text><Link href={`${site}${path}`} openNewTab>{text}</Link></Text>;
  const pageLink = (f: FnRow, text = f.title) => link(`/wiki/pages/viewpage.action?pageId=${f.pageId}`, text);
  const ticketLinks = (keys: string[]) =>
    keys.length ? <Stack space="space.025">{keys.map((k) => <React.Fragment key={k}>{link(`/browse/${k}`, k)}</React.Fragment>)}</Stack> : <Muted>—</Muted>;

  const m = view.matrix;
  const learnedCount = m.fns.length;
  // Learned functions in the matrix's order, then the docs not learned yet (one row each).
  const fns = [...view.functions].sort((a, b) => {
    const i = (f: FnRow) => (f.learned ? m.fns.indexOf(f.id) : m.fns.length);
    return i(a) - i(b);
  });
  const learnedFns = fns.filter((f) => f.learned);
  const learnedDocs = new Set(learnedFns.map((f) => f.pageId)).size;
  // From the docs list: the app has no record of a doc nobody has opened yet.
  const notLearned = (docs ?? []).filter((d) => !d.notReq && d.state === 'writing').length;
  const notAll =
    notLearned > 0 ? (
      <Muted>{notLearned === 1 ? "1 doc isn't learned yet, so this may be missing functions." : `${notLearned} docs aren't learned yet, so this may be missing functions.`}</Muted>
    ) : null;

  // Search: one box filters every tab. A function matches by its name, or by any table, field or other name it uses.
  const needle = q.trim().toLowerCase();
  const has = (...xs: (string | null | undefined)[]) => !needle || xs.some((x) => (x ?? '').toLowerCase().includes(needle));
  const dict = m.dictionary.filter((d) => has(d.entity, d.field, ...d.aliases, ...d.usedBy.map((u) => u.fn)));
  const hitFns = new Set(m.fns.filter((f) => has(m.names[f]) || dict.some((d) => d.usedBy.some((u) => u.id === f))));
  const fnHit = (f: FnRow) => has(f.title, ...f.tickets, f.purpose, f.owner) || hitFns.has(f.id);

  // One tab: the "not learned yet" card, or a short intro, the table (20 rows a page), a no-match line and the "not all learned" note.
  const panel = (o: { empty: boolean; emptyTitle: string; emptyText?: string; intro: string; head: string[]; widths?: number[]; tags?: Record<string, string>; rows: object[]; before?: React.ReactNode; after?: React.ReactNode; partial?: boolean }) => (
    <Box xcss={tabBody}>
      {o.empty ? (
        <NotYet title={o.emptyTitle}>{o.emptyText ?? startHint}</NotYet>
      ) : (
        <Stack space="space.150">
          {o.intro && <Muted>{o.intro}</Muted>}
          {o.before}
          <DynamicTable head={table(o.head, o.widths, o.tags)} rows={o.rows as never} rowsPerPage={20} />
          {needle && o.rows.length === 0 && <Muted>{`Nothing here matches "${q.trim()}".`}</Muted>}
          {o.after}
          {o.partial !== false && notAll}
        </Stack>
      )}
    </Box>
  );

  // CRUD Matrix: functions as rows, tables as columns (A to Z, 10 at a time), plus the letters no function does yet.
  // A search keeps only the tables it touches.
  const tables = [...m.entities].sort().filter((e) => !needle || dict.some((d) => d.entity === e));
  const shownTables = tables.slice(colPage * COLS, colPage * COLS + COLS);
  const tablePager = tables.length > COLS && (
    <Inline space="space.100" alignBlock="center" alignInline="end">
      <Text size="small">{`Tables ${shownTables[0]}–${shownTables[shownTables.length - 1]} of ${tables.length}`}</Text>
      <Button isDisabled={colPage === 0} onClick={() => setColPage(colPage - 1)}>Previous Tables</Button>
      <Button isDisabled={(colPage + 1) * COLS >= tables.length} onClick={() => setColPage(colPage + 1)}>Next Tables</Button>
    </Inline>
  );
  // "+N more": a long list of functions shows 3, and the rest opens the CRUD Matrix searched for that table or field.
  const showAll = (search: string) => { setQ(search); setColPage(0); setMenu('CRUD Matrix'); };
  const few = (items: React.ReactNode[], search: string) => (
    <Stack space="space.025">
      {items.slice(0, 3)}
      {items.length > 3 && <LinkButton onClick={() => showAll(search)}>{`+${items.length - 3} more`}</LinkButton>}
    </Stack>
  );
  const matrixRows = [
    ...m.fns.filter((f) => hitFns.has(f)).map((f) => ({
      key: f,
      cells: [{ key: 'Function', content: <Text weight="semibold">{m.names[f]}</Text> }, ...shownTables.map((e) => ({ key: e, content: <Letters letters={m.grid[f][e]} /> }))],
    })),
    ...[{
      key: 'gaps',
      cells: [
        { key: 'Function', content: <Text weight="semibold">No Function Does Yet</Text> },
        ...shownTables.map((e) => ({
          key: e,
          content: m.gaps[e].length ? (
            <Inline space="space.050">{m.gaps[e].map((l) => <Lozenge key={l} appearance="moved">{l}</Lozenge>)}</Inline>
          ) : (
            <Muted>Full life cycle</Muted>
          ),
        })),
      ],
    }],
  ];

  // CRUD Check: per table, which functions do each letter; a missing letter is a question for the client.
  const doers = (e: string, l: Letter) => m.fns.filter((f) => m.grid[f][e].includes(l));
  const checkRows = m.entities.filter((e) => dict.some((d) => d.entity === e)).map((e) => ({
    key: e,
    cells: [
      { key: 'Table', content: <Text weight="semibold">{e}</Text> },
      ...(['C', 'R', 'U', 'D'] as Letter[]).map((l) => {
        const who = doers(e, l);
        return {
          key: l,
          content: who.length ? (
            few(who.map((f) => <Text key={f} size="small">{m.names[f]}</Text>), e)
          ) : (
            <Stack space="space.025">
              <Inline>
                <Lozenge appearance="moved" isBold>Missing</Lozenge>
              </Inline>
              <Text size="small" color="color.text.subtle">Needs Clarification</Text>
            </Stack>
          ),
        };
      }),
    ],
  }));

  // Function List: the matrix's rows, with the ticket key as the ID.
  const fnRows = fns.filter(fnHit).map((f) => ({
    key: f.id,
    cells: [
      { key: 'ID', content: ticketLinks(f.tickets) },
      { key: 'Function', content: pageLink(f, f.fn ?? f.title) },
      {
        key: 'What It Does',
        content: !f.learned ? <Muted>—</Muted> : f.purpose ? <Text>{f.purpose}</Text> : <Muted>Not in the doc.</Muted>,
      },
      { key: 'Owner', content: f.owner ? <Text>{f.owner}</Text> : <Muted>—</Muted> },
      { key: 'State', content: <StateTag state={f.state} /> },
    ],
  }));

  // Data Dictionary: one row per field, with the other names the docs use and the functions that use it.
  const dictRows = dict.map((d) => ({
    key: `${d.entity}/${d.field}`,
    cells: [
      { key: 'Table', content: <Text>{d.entity}</Text> },
      { key: 'Field', content: d.field ? <Text weight="semibold">{d.field}</Text> : <Muted>Not in the doc.</Muted> },
      { key: 'Also Called', content: d.aliases.length ? <Text>{d.aliases.map((a) => `"${a}"`).join(', ')}</Text> : <Muted>—</Muted> },
      {
        key: 'Used By',
        content: few(
          d.usedBy.map((u) => (
            <Inline key={u.id} space="space.075" alignBlock="baseline">
              <Text size="small">{u.fn}</Text>
              <Letters letters={u.letters} />
            </Inline>
          )),
          d.field || d.entity,
        ),
      },
    ],
  }));

  // Traceability (light): each requirement linked to its ticket and the people on it.
  const traceRows = learnedFns.filter(fnHit).map((f) => ({
    key: f.id,
    cells: [
      { key: 'Requirement Page', content: pageLink(f) },
      { key: 'Function', content: <Text>{f.fn ?? f.title}</Text> },
      { key: 'Ready Version', content: <Text>{`Version ${f.readyVersion ?? '—'}`}</Text> },
      { key: 'Page History', content: link(`/wiki/spaces/${spaceKey}/history/${f.pageId}`, 'Page History') },
      { key: 'Jira Ticket', content: f.tickets.length ? ticketLinks(f.tickets) : <Lozenge appearance="removed">No Jira Ticket</Lozenge> },
      {
        key: 'People on the Ticket',
        content: f.people.length ? (
          <Stack space="space.025">{f.people.map((p) => <Text key={p} size="small">{p}</Text>)}</Stack>
        ) : (
          <Muted>—</Muted>
        ),
      },
      { key: 'Changes Posted', content: <Text>{String(f.changes)}</Text> },
    ],
  }));

  // Change Log: every decided change, newest first.
  const logRows = view.changeLog.filter((c) => has(c.title, c.headline, c.why, ...c.tickets)).map((c, i) => ({
    key: `${c.at}-${i}`,
    cells: [
      { key: 'When', content: <Text>{new Date(c.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</Text> },
      { key: 'Doc', content: <Text>{`${c.title}, version ${c.fromVersion} → ${c.toVersion}`}</Text> },
      { key: 'What Changed', content: <Text>{c.headline}</Text> },
      { key: 'Why', content: c.why ? <Text>{c.why}</Text> : <Muted>—</Muted> },
      {
        key: 'Decision',
        content: (
          <Stack space="space.025">
            <Lozenge appearance={c.outcome === 'Posted' ? 'success' : 'default'}>{c.outcome === 'Posted' ? 'Posted' : 'Nobody Told'}</Lozenge>
            <Text size="small">{`by ${c.decidedBy}`}</Text>
          </Stack>
        ),
      },
      { key: 'Told', content: c.tickets.length ? <Text>{c.tickets.join(', ')}</Text> : <Muted>—</Muted> },
    ],
  }));

  // Get Started: the walkthrough for someone trying the app. A step ticks itself when the app sees it done.
  const sampleDocs = (docs ?? []).filter((d) => SAMPLE.some((s) => s.title === d.title));
  const editDoc = sampleDocs.find((d) => d.title === SAMPLE_EDIT.doc);
  const editUrl = `${site}/wiki/pages/viewpage.action?pageId=${editDoc?.pageId}`;
  const states = view.functions.map((f) => f.state);
  const steps = [
    { title: 'Load the Sample Docs', line: 'Creates the sample requirement pages in this space, and their Jira tickets in the Jira space you pick.', done: view.sampleLoaded, doneLine: 'Done: the sample docs are in this space.' },
    {
      title: 'Mark the Sample Docs as Ready',
      line: (
        <Stack space="space.050">
          <Text size="small" color="color.text.subtle">In Docs in This Space, click <Strong>Mark as Ready</Strong> on each of these docs:</Text>
          <List type="unordered">
            {SAMPLE.map((s) => s.title).sort((a, b) => a.localeCompare(b)).map((t) => (
              <ListItem key={t}><Text size="small" color="color.text.subtle">{t}</Text></ListItem>
            ))}
          </List>
          <Text size="small" color="color.text.subtle">For other pages that aren't requirement docs, click <Strong>Not a Requirement Spec</Strong>.</Text>
          <Text size="small" color="color.text.subtle">When all are ready, come back here: Try It → Get Started.</Text>
        </Stack>
      ),
      done: sampleDocs.length > 0 && sampleDocs.every((d) => d.state !== 'writing'), // all of them: an edit is followed into the other docs
    },
    {
      title: 'Edit a Ready Doc',
      line: (
        <Stack space="space.050">
          <Text size="small" color="color.text.subtle">
            Open {editDoc ? <Link href={editUrl} openNewTab>{SAMPLE_EDIT.doc}</Link> : SAMPLE_EDIT.doc}, click <Strong>Edit</Strong>, and add this line at the end of the page:
          </Text>
          <Text size="small"><Strong>{SAMPLE_EDIT.line}</Strong></Text>
          <Text size="small" color="color.text.subtle">Then click <Strong>Update</Strong>.</Text>
          <Text size="small" color="color.text.subtle">
            Why: {SAMPLE_EDIT.why} <Strong>{SAMPLE_EDIT.other}</Strong>{SAMPLE_EDIT.otherWhy}
          </Text>
          <Text size="small" color="color.text.subtle">The check takes about a minute. Then come back here: Try It → Get Started.</Text>
        </Stack>
      ), done: view.changeLog.length > 0 || states.some((st) => st === 'review' || st === 'held' || st === 'failed') },
    {
      title: 'See the Change',
      line: (
        <Stack space="space.050">
          <Text size="small" color="color.text.subtle">In <Strong>Changes to Review</Strong>, click <Strong>See the Change</Strong> on {SAMPLE_EDIT.doc} and look for:</Text>
          <List type="unordered">
            <ListItem><Text size="small" color="color.text.subtle"><Strong>What Changed:</Strong> {SAMPLE_EDIT.changed}</Text></ListItem>
            <ListItem>
              <Text size="small" color="color.text.subtle">
                <Strong>Functions Affected:</Strong> <Strong>{SAMPLE_EDIT.other}</Strong>, tagged <Strong>From Another Doc</Strong>. Nobody linked it to {SAMPLE_EDIT.doc}, but it uses the same {SAMPLE_EDIT.data}.
              </Text>
            </ListItem>
          </List>
          <Text size="small" color="color.text.subtle">Then click <Strong>Post to Jira Tickets</Strong> at the bottom. This adds a comment to each affected function's ticket, for the people on it.</Text>
        </Stack>
      ),
      done: view.changeLog.some((c) => c.outcome === 'Posted'),
    },
    { title: 'See the Comment in Jira', line: 'Open a ticket to see what the team gets.', done: sawComment || view.sawComment },
  ];
  const now = steps.findIndex((st) => !st.done);
  // From the newest post: a ticket of another doc (one nobody linked to the edit), else the edited doc's own.
  const lastPost = view.changeLog.find((c) => c.outcome === 'Posted');
  const ownTickets = view.functions.filter((f) => f.pageId === lastPost?.pageId).flatMap((f) => f.tickets);
  const postedTicket = lastPost?.tickets.find((t) => !ownTickets.includes(t)) ?? lastPost?.tickets[0];
  const dev = ctx?.environmentType === 'DEVELOPMENT';
  const stepAction = (i: number) =>
    i === 0 ? (
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="end">
          <Box xcss={jiraPick}>
            <Stack space="space.050">
              <Label labelFor="jira-space">Jira Space for the Tickets</Label>
              <Select inputId="jira-space" options={noNewSpace ? (projects ?? []) : [newJira, ...(projects ?? [])]} value={jira} isLoading={!projects && !projectsFailed} onChange={(o: Pick) => setJira(o)} />
            </Stack>
          </Box>
          <Button appearance="primary" isDisabled={!jira || loading || projectsFailed} onClick={loadSample}>Load Sample Data</Button>
          {loading && <Spinner label="Loading the sample data" />}
        </Inline>
        {noNewSpace && <Text size="small" color="color.text.danger">Couldn't create the Jira space. Pick one instead.</Text>}
        {noNewSpace && projects?.length === 0 && <Text size="small" color="color.text.subtle">No Jira space found where you can create tickets.</Text>}
        {/* ponytail: every space has a home page, so more than one page that isn't the sample's means the person's own pages */}
        {!view.sampleLoaded && (docs ?? []).filter((d) => !SAMPLE.some((s) => s.title === d.title)).length > 1 && (
          <SectionMessage appearance="warning">
            <Text>This space already has pages. The sample adds its own pages here. For a clean try, create a new space and open Mise en Place there.</Text>
          </SectionMessage>
        )}
        {sampleError && (
          <SectionMessage appearance="error" title="Couldn't Load All the Sample Data">
            <Text>{`${sampleError}. What is already made stays.`} Click Load Sample Data again to finish the rest.</Text>
          </SectionMessage>
        )}
      </Stack>
    ) : i === 3 ? (
      <Button appearance="primary" onClick={() => pick(CHANGES)}>Open Changes to Review</Button>
    ) : i === 1 ? (
      <Button appearance="primary" onClick={() => setMenu(DOCS)}>Open Docs in This Space</Button>
    ) : i === 2 && editDoc ? (
      <Button appearance="primary" iconAfter="shortcut" onClick={() => router.open(editUrl)}>{`Open ${SAMPLE_EDIT.doc}`}</Button>
    ) : i === 4 && postedTicket ? (
      <Button appearance="primary" iconAfter="shortcut" onClick={() => { setSawComment(true); invoke('sawComment'); router.open(`${site}/browse/${postedTicket}`); }}>{`Open ${postedTicket} in Jira`}</Button>
    ) : null;
  // One card of Get Started: a step, or a What Else to Try item (same look, never ticked).
  const stepCard = (c: { key: string; mark: React.ReactNode; title: string; line: React.ReactNode; action: React.ReactNode; current: boolean }) => (
    <Box key={c.key} xcss={c.current ? stepNow : card}>
      {/* The button sits under the words, lined up with them, never under the number. */}
      <Inline space="space.200" alignBlock="start">
        {c.mark}
        <Stack space="space.150" alignInline="start">
          <Stack space="space.050">
            <Text weight="semibold">{c.title}</Text>
            {c.line}
          </Stack>
          {c.action}
        </Stack>
      </Inline>
    </Box>
  );
  const getStarted = (
    <Stack space="space.200">
      <Stack space="space.075">
        <Heading size="medium">{START}</Heading>
        <Muted>Try Mise en Place on sample docs, one step at a time.</Muted>
      </Stack>
      {steps.map((st, i) =>
        stepCard({
          key: st.title,
          mark: st.done ? <Icon glyph="check-circle" label="Done" color="color.icon.success" /> : <Badge appearance={i === now ? 'primary' : 'default'}>{i + 1}</Badge>,
          title: st.title,
          line: (
            <>
              {typeof st.line === 'string' ? <Text size="small" color="color.text.subtle">{st.line}</Text> : st.line}
              {st.done && st.doneLine && <Text size="small" color="color.text.success">{st.doneLine}</Text>}
            </>
          ),
          action: i === now && stepAction(i),
          current: i === now,
        }),
      )}
      {/* Not part of the walkthrough: the rest of the app, as cards like the steps, numbered, never ticked. */}
      <Box xcss={moreTop}>
        <Stack space="space.075">
          <Heading size="medium">What Else to Try</Heading>
          <Muted>The rest of Mise en Place, once you have seen a change.</Muted>
        </Stack>
      </Box>
      {[
        {
          title: 'Questions From the AI',
          line: <Text size="small" color="color.text.subtle">What the AI found missing or unclear in the docs. Answer one, or mark it <Strong>Known, Not Written Yet</Strong>.</Text>,
          action: <Button onClick={() => pick(QUESTIONS)}>Open Questions From the AI</Button>,
        },
        {
          title: 'How It Knows',
          line: <Text size="small" color="color.text.subtle">The CRUD Matrix, Data Dictionary, Function List, Traceability and CRUD Check, all learned from your docs.</Text>,
          action: (
            <Inline space="space.100" shouldWrap>
              {LEARNED.filter((x) => x !== 'Change Log').map((x) => <Button key={x} onClick={() => pick(x)}>{`Open ${x}`}</Button>)}
            </Inline>
          ),
        },
        {
          title: 'Ask Rovo',
          line: (
            <>
              <Text size="small" color="color.text.subtle">Click <Strong>Ask Rovo</Strong> at the top, pick the <Strong>Mise en Place</Strong> agent, and ask "Which functions use the {SAMPLE_EDIT.data}?"</Text>
              {/* Rovo comes with Jira and Confluence Cloud's paid plans, not Free (atlassian.com/software/rovo, checked 8 Dec) */}
              <Text size="small" color="color.text.subtle">No Ask Rovo button? Rovo, Atlassian's AI, comes with the Standard, Premium and Enterprise plans of Confluence and Jira. Move your site to one of them to turn it on. Everything else in Mise en Place works without it.</Text>
            </>
          ),
          action: null,
        },
        {
          title: 'Change Log',
          line: <Text size="small" color="color.text.subtle">Every change you posted or closed, and who was told.</Text>,
          action: <Button onClick={() => pick('Change Log')}>Open Change Log</Button>,
        },
        {
          title: 'AI Usage',
          line: <Text size="small" color="color.text.subtle">Every time the AI read a doc or checked an edit, and what it cost.</Text>,
          action: <Button onClick={() => pick(USAGE)}>Open AI Usage</Button>,
        },
      ].map((x, i) => stepCard({ key: x.title, mark: <Badge>{i + 1}</Badge>, title: x.title, line: x.line, action: x.action, current: false }))}
      {dev && (
        <Box xcss={sunken}>
          <Stack space="space.100">
            <Muted>Development only: deletes everything Mise en Place saved on this site. The AI spend stays.</Muted>
            {/* Nothing is deleted on the first click: it asks once more, with a red button. */}
            {confirmReset ? (
              <Inline space="space.100">
                <Button appearance="subtle" onClick={() => setConfirmReset(false)}>Cancel</Button>
                <Button appearance="danger" isDisabled={busy} onClick={() => { setConfirmReset(false); setMenu(null); call('resetAll').then(loadDocs); }}>Yes, Reset Everything</Button>
              </Inline>
            ) : (
              <Inline>
                <Button appearance="subtle" onClick={() => setConfirmReset(true)}>Reset Everything</Button>
              </Inline>
            )}
          </Stack>
        </Box>
      )}
    </Stack>
  );

  // Docs in This Space: every page, its state, and Mark as Ready on docs that aren't ready.
  const reqDocs = (docs ?? []).filter((d) => !d.notReq);
  const counts = (st: PageState) => reqDocs.filter((d) => d.state === st).length;
  const statusOptions = [
    { label: `All (${reqDocs.length})`, value: 'all' },
    ...(Object.keys(stateText) as PageState[]).filter((st) => counts(st) > 0).map((st) => ({ label: `${stateText[st]} (${counts(st)})`, value: st })),
  ];
  const findNeedle = find.trim().toLowerCase();
  const found = (d: Doc) => !findNeedle || d.title.toLowerCase().includes(findNeedle);
  const shown = reqDocs.filter((d) => (status === 'all' || d.state === status) && found(d));
  const notReqDocs = (docs ?? []).filter((d) => d.notReq && found(d));
  const moveDoc = async (pageId: string, on: boolean) => {
    setBusy(true);
    await invoke('setNotReq', { pageId, on });
    await loadDocs();
    setBusy(false);
  };
  const focusIndex = shown.findIndex((d) => d.pageId === focus);
  // One way in per status: a blue button when the doc needs you, a link when there's only something to look at.
  const tryAgain = async (pageId: string) => {
    setBusy(true);
    await invoke('retryCheck', { pageId });
    setBusy(false);
    setOpenDoc(pageId); // the window shows the result: the change, or the error again
  };
  const docAction = (d: Doc) => {
    if (d.state === 'ready')
      return <LinkButton onClick={() => setOpenDoc(d.pageId)}>See What It Learned</LinkButton>;
    if (d.state === 'held') return null;
    if (d.state === 'writing')
      return (
        <Inline space="space.100">
          <Button appearance="primary" onClick={() => setOpenDoc(d.pageId)}>Mark as Ready</Button>
          <Button isDisabled={busy} onClick={() => moveDoc(d.pageId, true)}>Not a Requirement Spec</Button>
        </Inline>
      );
    if (d.state === 'review') return <Button appearance="primary" onClick={() => setOpenDoc(d.pageId)}>See the Change</Button>;
    return <Button appearance="primary" isDisabled={busy} onClick={() => tryAgain(d.pageId)}>{busy ? 'Checking…' : 'Try Again'}</Button>;
  };
  const docRows = shown.map((d) => ({
    key: d.pageId,
    cells: [
      { key: 'Doc', content: link(`/wiki/pages/viewpage.action?pageId=${d.pageId}`, d.title) },
      { key: 'Status', content: <StateTag state={d.state} /> },
      { key: 'Action', content: docAction(d) },
    ],
  }));
  const docsView = (
    <Stack space="space.200">
      <Stack space="space.050">
        <Heading size="medium">{DOCS}</Heading>
      </Stack>
      <Inline space="space.200" shouldWrap>
        <Box xcss={narrowSearch}>
          <Stack space="space.050">
            <Label labelFor="doc-search">Find a Doc</Label>
            <Textfield id="doc-search" placeholder="A doc title" defaultValue="" onChange={(e) => setFind(e.target.value)} />
          </Stack>
        </Box>
        <Box xcss={narrowStatus}>
          <Stack space="space.050">
            <Label labelFor="doc-status">Status</Label>
            <Select
              inputId="doc-status"
              options={statusOptions}
              value={statusOptions.find((o) => o.value === status) ?? statusOptions[0]}
              onChange={(o: { value: string }) => setStatus(o.value)}
            />
          </Stack>
        </Box>
      </Inline>
      {docsFailed ? (
        <SectionMessage appearance="error" title="Couldn't Load the Docs">
          <Text>Reload the page to try again.</Text>
        </SectionMessage>
      ) : !docs ? (
        <Spinner label="Loading the docs" />
      ) : (
        <Stack space="space.100">
          <DynamicTable
            head={{ cells: [{ key: 'Doc', content: 'Doc' }, { key: 'Status', content: 'Status' }, { key: 'Action', content: 'Action' }] }}
            rows={docRows}
            rowsPerPage={20}
            defaultPage={focusIndex >= 0 ? Math.floor(focusIndex / 20) + 1 : 1}
            highlightedRowIndex={focusIndex >= 0 ? [focusIndex % 20] : undefined}
          />
          {shown.length === 0 && <Muted>{findNeedle ? `No doc matches "${find.trim()}".` : 'No doc has this status.'}</Muted>}
          {notReqDocs.length > 0 && (
            <Stack space="space.100">
              <Heading size="small">{`Not Requirement Specs (${notReqDocs.length})`}</Heading>
              <DynamicTable
                head={{ cells: [{ key: 'Doc', content: 'Doc' }, { key: 'Action', content: 'Action' }] }}
                rows={notReqDocs.map((d) => ({
                  key: d.pageId,
                  cells: [
                    { key: 'Doc', content: link(`/wiki/pages/viewpage.action?pageId=${d.pageId}`, d.title) },
                    { key: 'Action', content: <Button isDisabled={busy} onClick={() => moveDoc(d.pageId, false)}>Move Back</Button> },
                  ],
                }))}
                rowsPerPage={20}
              />
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  );

  // Changes to Review: the docs waiting for a decision, newest edit first. A running check, a held or a failed one shows what Docs in This Space shows.
  const changesView = (
    <Stack space="space.200">
      <Stack space="space.075">
        <Heading size="medium">{`${CHANGES} (${view.changes.length})`}</Heading>
        <Muted>Ready docs that were edited. Check each one, then tell the people on its Jira tickets.</Muted>
      </Stack>
      {view.changes.length === 0 ? (
        <Box xcss={sunken}>
          <Stack space="space.150">
            <Text>No change is waiting. When someone edits a ready doc, the app checks the edit and lists it here.</Text>
            <Inline><Button onClick={() => setMenu(DOCS)}>Open Docs in This Space</Button></Inline>
          </Stack>
        </Box>
      ) : (
        <DynamicTable
          head={table(['Doc', 'What Changed', 'It Touches', 'Action'], [26, 34, 20, 20], { 'What Changed': 'Written by the AI' })}
          rowsPerPage={20}
          rows={view.changes.map((c) => ({
            key: c.pageId,
            cells: [
              {
                key: 'Doc',
                content: (
                  <Stack space="space.025">
                    {link(`/wiki/pages/viewpage.action?pageId=${c.pageId}`, c.title)}
                    <Muted>{`Version ${c.fromVersion} → ${c.toVersion}, ${day(c.editedAt)}`}</Muted>
                  </Stack>
                ),
              },
              { key: 'What Changed', content: c.headline ? <Text>{c.headline}</Text> : c.state === 'review' ? <Muted>—</Muted> : <StateTag state={c.state} /> },
              {
                key: 'It Touches',
                content: c.functionCount === undefined ? <Muted>—</Muted> : (
                  <Stack space="space.025">
                    <Text>{c.functionCount === 1 ? '1 function' : `${c.functionCount} functions`}</Text>
                    <Muted>{`in ${c.otherDocCount} other ${c.otherDocCount === 1 ? 'doc' : 'docs'}`}</Muted>
                  </Stack>
                ),
              },
              {
                key: 'Action',
                content: c.state === 'review' && !c.headline ? <Inline space="space.100"><Spinner size="small" label="Checking the Edit" /><Text>Checking the Edit…</Text></Inline> : docAction({ pageId: c.pageId, title: c.title, state: c.state, notReq: false }),
              },
            ],
          }))}
        />
      )}
    </Stack>
  );

  // One learned view: its name, what the app has learned so far, the search box, then the table.
  const learnedView = (name: string, body: React.ReactNode) => (
    <Stack space="space.200">
      <Stack space="space.075">
        <Heading size="medium">{name}</Heading>
        <Muted>
          {learnedCount === 0
            ? 'Nothing yet. This fills in as you mark docs as ready.'
            : learnedDocs === 1 ? 'Learned from 1 doc and checked by you.' : `Learned from ${learnedDocs} docs and checked by you.`}
        </Muted>
      </Stack>
      {learnedCount > 0 && (
        <Box xcss={narrowSearch}>
          <Stack space="space.050">
            <Label labelFor="learned-search">Search</Label>
            <Textfield id="learned-search" placeholder="A function, table or field" defaultValue={q} onChange={(e) => { setQ(e.target.value); setColPage(0); }} />
          </Stack>
        </Box>
      )}
      {body}
    </Stack>
  );

  // Questions From the AI: what the docs don't say yet. Nothing disappears: a question moves New → Waiting for the
  // Client → Closed (or straight to Closed), and Move Back makes it New again. The client's answer is typed in a window.
  const qNeedle = qFind.trim().toLowerCase();
  const qs = view.questions.filter((x) => !qNeedle || [x.text, x.doc].some((s) => s.toLowerCase().includes(qNeedle)));
  // A gap's question links to the CRUD Check, searched for its table; any other question to its doc.
  const docLink = (x: AskedQuestion) =>
    x.table ? (
      <Inline>
        <LinkButton onClick={() => { setAnswering(null); setQ(x.table ?? ''); setColPage(0); setMenu('CRUD Check'); }}>CRUD Check</LinkButton>
      </Inline>
    ) : (
      link(`/wiki/pages/viewpage.action?pageId=${x.pageId}`, x.doc)
    );
  const qSection = (title: string, list: AskedQuestion[], cols: string[], widths: number[], cells: (x: AskedQuestion) => React.ReactNode[]) =>
    list.length > 0 && (
      <Stack space="space.100">
        <Heading size="small">{`${title} (${list.length})`}</Heading>
        <DynamicTable
          head={table(cols, widths)}
          rows={list.map((x) => ({ key: x.id, cells: cells(x).map((content, i) => ({ key: cols[i] || 'Action', content })) }))}
          rowsPerPage={20}
        />
      </Stack>
    );
  const questionsView = (
    <Stack space="space.200">
      <Stack space="space.075">
        <Inline space="space.100" alignBlock="baseline">
          <Heading size="medium">{QUESTIONS}</Heading>
          <AiTag>Written by the AI</AiTag>
        </Inline>
        <Muted>What your docs don't say yet.</Muted>
      </Stack>
      {view.questions.length === 0 ? (
        <Muted>Nothing yet. This fills in as you mark docs as ready.</Muted>
      ) : (
        <>
          <Box xcss={narrowSearch}>
            <Stack space="space.050">
              <Label labelFor="question-search">Search</Label>
              <Textfield id="question-search" placeholder="A question or a doc" defaultValue={qFind} onChange={(e) => setQFind(e.target.value)} />
            </Stack>
          </Box>
          {qSection('New', qs.filter((x) => x.status === 'New'), ['Question', 'From the Doc', 'Action'], [45, 22, 33], (x) => [
            <Text>{x.text}</Text>,
            docLink(x),
            <Select inputId={`action-${x.id}`} options={actions} placeholder="Pick One" isDisabled={busy} onChange={(o: { value: string }) => call('answerQuestion', { id: x.id, action: o.value })} />,
          ])}
          {qSection('Waiting for the Client', qs.filter((x) => x.status === 'Waiting'), ['Question', 'From the Doc', 'Asked On', "Client's Answer"], [45, 22, 13, 20], (x) => [
            <Text>{x.text}</Text>,
            docLink(x),
            <Text>{day(x.askedAt)}</Text>,
            <Button isDisabled={busy} onClick={() => setAnswering(x)}>Add the Answer</Button>,
          ])}
          {qSection('To Write in the Doc', qs.filter((x) => x.status === 'To Write'), ['Question', 'From the Doc', 'Marked On', ''], [45, 22, 13, 20], (x) => [
            <Text>{x.text}</Text>,
            docLink(x),
            <Text>{day(x.askedAt)}</Text>,
            <Button isDisabled={busy} onClick={() => call('answerQuestion', { id: x.id, action: 'Move Back' })}>Move Back</Button>,
          ])}
          {qSection('Closed', qs.filter((x) => x.status !== 'New' && x.status !== 'Waiting' && x.status !== 'To Write'), ['Question', 'From the Doc', 'Outcome', 'Answer', 'Closed On', ''], [34, 16, 12, 14, 12, 12], (x) => [
            <Text>{x.text}</Text>,
            docLink(x),
            <Text>{x.by ? 'Answered by a Doc' : x.status}</Text>,
            x.status === 'Answered' ? <LinkButton onClick={() => setSeeing(x)}>See the Answer</LinkButton> : <Muted>—</Muted>,
            <Text>{day(x.closedAt)}</Text>,
            <Button isDisabled={busy} onClick={() => call('answerQuestion', { id: x.id, action: 'Move Back' })}>Move Back</Button>,
          ])}
          {qNeedle && qs.length === 0 && <Muted>{`Nothing here matches "${qFind.trim()}".`}</Muted>}
        </>
      )}
    </Stack>
  );
  const saveAnswer = async (answer: string) => {
    if (!answering) return;
    await call('answerQuestion', { id: answering.id, action: 'Answered', answer });
    setAnswering(null);
  };

  const learnedBodies: Record<string, React.ReactNode> = {
    'CRUD Matrix': panel({ empty: learnedCount === 0, emptyTitle: 'No Matrix Yet', intro: 'Which function creates (C), reads (R), updates (U) or deletes (D) which data.', head: ['Function', ...shownTables], rows: matrixRows, before: tablePager }),
    'Data Dictionary': panel({ empty: learnedCount === 0, emptyTitle: 'No Data Learned Yet', intro: '', head: ['Table', 'Field', 'Also Called', 'Used By'], tags: { 'Also Called': 'Learned by the AI' }, rows: dictRows }),
    'Function List': panel({ empty: fns.length === 0, emptyTitle: 'No Functions Yet', intro: '', head: ['ID', 'Function', 'What It Does', 'Owner', 'State'], widths: [16, 22, 32, 12, 18], tags: { 'What It Does': 'Learned by the AI' }, rows: fnRows }),
    Traceability: panel({
      empty: learnedFns.length === 0,
      emptyTitle: 'Nothing Traced Yet',
      intro: '',
      head: ['Requirement Page', 'Function', 'Ready Version', 'Page History', 'Jira Ticket', 'People on the Ticket', 'Changes Posted'],
      widths: [16, 20, 12, 12, 14, 14, 12],
      rows: traceRows,
    }),
    'CRUD Check': panel({
      empty: learnedCount === 0,
      emptyTitle: 'Nothing to Check Yet',
      intro: 'Every table should be created, read, updated and deleted by some function. A gap is a question, not an error.',
      head: ['Table', 'Create', 'Read', 'Update', 'Delete'],
      rows: checkRows,
    }),
    'Change Log': panel({
      empty: view.changeLog.length === 0,
      emptyTitle: 'No Changes Yet',
      emptyText: 'When a ready doc changes and you post it to the Jira tickets, or choose Tell Nobody, your decision is recorded here.',
      intro: '',
      head: ['When', 'Doc', 'What Changed', 'Why', 'Decision', 'Told'],
      widths: [17, 15, 28, 14, 14, 12],
      tags: { 'What Changed': 'Written by the AI' },
      rows: logRows,
      partial: false,
    }),
  };

  // U14 AI Usage: one row per AI job in this space, and this month's totals, which add up to the top line.
  const usageWhat = { read: 'Read the Doc', gaps: 'Wrote Gap Questions', check: 'Checked the Edit' };
  const usageFailed = { read: "Couldn't Read This Doc", gaps: '', check: "Couldn't Check the Edit" };
  const u = view.usage;
  const usageTotals = <Muted>{`This space this month: ${usd(u.space)}. Other spaces on this site: ${usd(u.other)}.${u.earlier >= 0.005 ? ` Before this list started: ${usd(u.earlier)}.` : ''}`}</Muted>;
  const usageView = (
    <Stack space="space.200">
      <Heading size="medium">{USAGE}</Heading>
      {panel({
        empty: u.rows.length === 0,
        emptyTitle: 'No AI Use Yet',
        emptyText: 'When the AI reads a doc or checks an edit in this space, it shows here with what it cost.',
        intro: 'Every time the AI read or checked something in this space, and what it cost.',
        head: ['When', 'What the AI Did', 'Doc', 'Model', 'Cost'],
        widths: [27, 19, 24, 18, 12],
        rows: u.rows.map((r, i) => ({
          key: `${r.at}-${i}`,
          cells: [
            { key: 'When', content: <Text>{new Date(r.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</Text> },
            { key: 'What the AI Did', content: <Text>{r.failed === 'none' ? 'Read the Doc: No Functions Found' : r.failed ? usageFailed[r.what] : usageWhat[r.what]}</Text> },
            { key: 'Doc', content: r.what === 'gaps' ? <LinkButton onClick={() => pick('CRUD Check')}>CRUD Check</LinkButton> : link(`/wiki/pages/viewpage.action?pageId=${r.pageId}`, r.title) },
            {
              key: 'Model',
              // a job whose answer another model tidied names both (its cost is in the row's total)
              content: r.tidiedBy ? <Stack space="space.025"><Text>{r.model}</Text><Muted>{`Answer tidied by ${r.tidiedBy}`}</Muted></Stack> : <Text>{r.model}</Text>,
            },
            { key: 'Cost', content: <Text>{usd(r.usd)}</Text> },
          ],
        })),
        after: usageTotals,
        partial: false,
      })}
      {u.rows.length === 0 && budget.used > 0 && usageTotals}
    </Stack>
  );

  const shownView =
    menu === USAGE ? usageView : menu === CHANGES ? changesView : menu === DOCS ? docsView : menu === QUESTIONS ? questionsView : menu === START ? getStarted : learnedView(menu, learnedBodies[menu]);

  return (
    <Box xcss={page}>
      <Stack space="space.400">
        <Stack space="space.150">
          <Text>
            Mise en Place learns your requirement docs. When one changes, it finds every function the change touches and, once
            you check it, tells their people on Jira. Nothing lives only in someone's head.
          </Text>
          <Stack space="space.075">
            <Inline space="space.100" alignBlock="baseline" shouldWrap>
              <Text>{budgetLine(budget)}</Text>
              {menu !== USAGE && <LinkButton onClick={() => pick(USAGE)}>See What the AI Did</LinkButton>}
            </Inline>
            <Box xcss={narrow}>
              <ProgressBar value={Math.min(1, budget.used / budget.cap)} ariaLabel="AI budget used" />
            </Box>
          </Stack>
          {budget.used >= budget.cap && (
            <SectionMessage appearance="warning" title="AI Budget Used Up">
              <Text>{budgetText}</Text>
            </SectionMessage>
          )}
        </Stack>

        {/* Jira is optional on the install screen (Forge allows one required app), and the app can't work without it. */}
        {projectsFailed ? (
          <SectionMessage appearance="warning" title="Add Jira to Use Mise en Place">
            <Text>Mise en Place can't work without Jira. Open the <Link href={INSTALL} openNewTab>install link</Link> again, tick <Strong>Jira</Strong>, and click <Strong>Install</Strong>. Then reload this page.</Text>
          </SectionMessage>
        ) : (
          <Inline space="space.400" alignBlock="start">
            <Box xcss={menuCol}>
              <SideMenu groups={menuGroups} selected={menu} onSelect={pick} />
            </Box>
            <Box key={menu} xcss={viewCol}>{shownView}</Box>
          </Inline>
        )}
      </Stack>

      <ModalTransition>
        {openDoc && (
          <Modal onClose={closeDoc} width="x-large">
            <ModalHeader>
              <ModalTitle>Mise en Place</ModalTitle>
              <Pressable xcss={closeIcon} onClick={closeDoc}><Icon glyph="cross" label="Close" /></Pressable>
            </ModalHeader>
            <ModalBody>
              <Box xcss={bottomSpace}>
                <PageWindow
                  pageId={openDoc}
                  onClose={closeDoc}
                  // "See in Data Dictionary": the search matches functions in Used By, so it shows only this doc's fields.
                  onSeeDictionary={(fn) => {
                    setQ(fn);
                    setMenu('Data Dictionary');
                    closeDoc();
                  }}
                />
              </Box>
            </ModalBody>
          </Modal>
        )}
      </ModalTransition>

      <ModalTransition>
        {answering && (
          <Modal onClose={() => setAnswering(null)}>
            <ModalHeader>
              <ModalTitle>Add the Client's Answer</ModalTitle>
              <Pressable xcss={closeIcon} onClick={() => setAnswering(null)}><Icon glyph="cross" label="Close" /></Pressable>
            </ModalHeader>
            <ModalBody>
              <Box xcss={bottomSpace}>
                <Stack space="space.400">
                  <Stack space="space.050"><FieldTitle>Question</FieldTitle><Text>{answering.text}</Text></Stack>
                  <Stack space="space.050"><FieldTitle>From the Doc</FieldTitle>{docLink(answering)}</Stack>
                  <AnswerForm busy={busy} onCancel={() => setAnswering(null)} onSave={saveAnswer} />
                </Stack>
              </Box>
            </ModalBody>
          </Modal>
        )}
      </ModalTransition>

      <ModalTransition>
        {seeing && (
          <Modal onClose={() => setSeeing(null)}>
            <ModalHeader>
              <ModalTitle>{seeing.by ? 'Answered by a Doc' : "The Client's Answer"}</ModalTitle>
              <Pressable xcss={closeIcon} onClick={() => setSeeing(null)}><Icon glyph="cross" label="Close" /></Pressable>
            </ModalHeader>
            <ModalBody>
              <Box xcss={bottomSpace}>
                <Stack space="space.400">
                  <Stack space="space.050"><FieldTitle>Question</FieldTitle><Text>{seeing.text}</Text></Stack>
                  {seeing.by ? (
                    <>
                      <Stack space="space.050">
                        <Inline space="space.100" alignBlock="center"><FieldTitle>Answer</FieldTitle><AiTag>Written by the AI</AiTag></Inline>
                        <Text>{seeing.answer}</Text>
                      </Stack>
                      <Stack space="space.050"><FieldTitle>Answered in</FieldTitle>{link(`/wiki/pages/viewpage.action?pageId=${seeing.by.pageId}`, seeing.by.title)}</Stack>
                      <Muted>{`Found on ${day(seeing.closedAt)}.`}</Muted>
                    </>
                  ) : (
                    <>
                      <Stack space="space.050"><FieldTitle>Client's Answer</FieldTitle><Text>{seeing.answer}</Text></Stack>
                      <Muted>{seeing.askedAt ? `Asked on ${day(seeing.askedAt)}, answered on ${day(seeing.closedAt)}.` : `Answered on ${day(seeing.closedAt)}.`}</Muted>
                    </>
                  )}
                  <Buttons>
                    <Button appearance="primary" onClick={() => setSeeing(null)}>Close</Button>
                  </Buttons>
                </Stack>
              </Box>
            </ModalBody>
          </Modal>
        )}
      </ModalTransition>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
