// Shapes shared by the resolvers and the screens.

export type Letter = 'C' | 'R' | 'U' | 'D';

// What the item under the page title shows.
// writing → ready (after Learn) → review (after an edit) → ready (after Post / Tell Nobody).
// held = an edit waits because the AI budget is used up; failed = the change check failed.
export type PageState = 'writing' | 'ready' | 'review' | 'held' | 'failed';
export const stateText: Record<PageState, string> = {
  writing: 'Writing',
  ready: 'Ready, Watching for Changes',
  review: 'Change to Review',
  held: 'AI Budget Used Up',
  failed: "Couldn't Check the Edit",
};

// What each state means: the hover text of the item under the page title, and the table in its popup.
export const stateTip: Record<PageState, string> = {
  writing: "This doc isn't marked ready yet. Mark it ready in Mise en Place.",
  ready: 'Mise en Place has learned this doc and is watching it for changes.',
  review: 'This doc changed after it was marked ready. Review the change in Mise en Place.',
  held: 'This doc changed, but the AI budget is used up. Mise en Place will check it when the budget is back.',
  failed: "This doc changed, but Mise en Place couldn't check it. Try again in Mise en Place.",
};

// The item under the title of a page the BA moved to "Not Requirement Specs".
export const notReqText = 'Not a Requirement Spec';
export const notReqTip = "You moved this page to Not Requirement Specs, so Mise en Place doesn't learn it.";

// One thing a function does with one field of one table, e.g. Send reminder SMS reads Patient / Phone number.
export type Row = { entity: string; field: string; letters: Letter[]; alias?: string };

// One function the AI found in a doc. A doc can have several (Shapes S1); a function is known by its page and its name (S2).
export type Learned = {
  fn: string;
  purpose?: string; // the AI's one line about what the function does
  tickets: string[]; // the page's own Jira tickets that are about this function (none, one or several, PLAN §6 Q17)
  rows: Row[];
};

// A function the change touches, found in this space's matrix (sure) or guessed by the AI (maybe).
export type Affected = {
  id: string; // "<pageId>/<function name>" (Shapes S2)
  fn: string;
  tickets: string[]; // the function's own Jira tickets (none, one or several)
  letters: Letter[]; // every letter it has on the changed data (Shapes S5); none for a maybe
  data: string; // the changed fields it uses, e.g. "Phone number"; empty for a maybe
  alias?: string; // the other name its doc gives the field
  uses?: string; // for a maybe: how it relates, e.g. "Reads the patient, not the phone number"
  line: string; // what the change may mean for this function
  check: string; // what to test or look at again
};

// A person on the told tickets: whoever is or was assigned, or watches (Jira's own data, U6). Assignees are mentioned by default.
export type Person = { accountId: string; name: string; role: 'Assignee' | 'Watcher'; tickets: string[] };

// One row of What Changed: which field (Shapes S4), what about it, before → after. field '' = the whole table.
export type Detail = { table: string; field: string; item: string; before: string; after: string; kind: 'Changed' | 'Added' | 'Removed' };

export type Draft = {
  page: { title: string; fromVersion: number; toVersion: number; editedBy: string; editedAt: string };
  headline: string;
  change: { details: Detail[] };
  fns: Learned[]; // what the doc says after the change, from the same AI answer (US-13; U6 saves it at the decision)
  affected: Affected[]; // use the changed data: told when posted
  maybe: Affected[]; // the AI's guess from the whole project: told only if the BA adds them
  people: Person[];
  reviewer: string;
  posted?: string[]; // tickets already posted after a partial post
  answered?: Found[]; // open questions the change answers (U9): closed when the BA decides
  questions?: string[]; // new questions the change raises (U9): in New when the BA decides
  waiting?: Record<string, string[]>; // questions waiting for the client, by the doc that asked (AC-9.2); read each time, never stored
  places?: Place[]; // U10: other ready docs that still say the old thing; missing when no other doc was read
  placesRead?: number; // U10: set only when the size limit stopped the reading: how many of placesOf docs were read
  placesOf?: number;
  docTitles?: Record<string, string>; // U13: the titles of the docs the affected functions come from, read each time, never stored
};

// U10: one place in another ready doc that still says the old thing, in the AI's words.
export type Place = { pageId: string; title: string; where: string; says: string; fix: string };

export type PageView = {
  pageId: string;
  title: string;
  state: PageState;
  budgetUsed?: boolean; // this month's AI budget is used up: Mark as Ready says so at once
  fns?: Learned[];
  draft?: Draft;
  readyVersion?: number;
  readyBy?: string;
  readyAt?: string; // ISO time the ready version was set (missing for docs marked ready before 3.59)
};

// The CRUD matrix: functions as rows, tables as columns (the common layout, docs/DESIGN.md §5 round 3).
export type Matrix = {
  fns: string[];
  entities: string[];
  names: Record<string, string>; // function id → its name (two docs can each have a "Search")
  grid: Record<string, Record<string, Letter[]>>; // grid[function id][table]
  gaps: Record<string, Letter[]>; // letters no function does yet, per table
  // The data dictionary: one row per field (field '' = the doc names only the table), its other names in the docs, and who uses it.
  dictionary: { entity: string; field: string; aliases: string[]; usedBy: { id: string; fn: string; letters: Letter[] }[] }[];
};

// One change log entry: saved when the BA posts a Review or chooses Tell Nobody.
export type ChangeEntry = {
  at: string; // ISO time
  spaceId: string; // one space is one project (US-25)
  pageId: string;
  title: string;
  fromVersion: number;
  toVersion: number;
  headline: string;
  why: string;
  decidedBy: string;
  tickets: string[];
  outcome: 'Posted' | 'Nobody Told'; // entries saved before 3.69 say 'Not a Change'
};

// One known doc on the app page: the function list and the traceability rows come from these.
// The AI's question about what a doc doesn't say yet (from the AI's reading).
// A question from a gap in the CRUD Check has no doc: `table` names the gap's table instead.
// `letter` is the missing C/R/U/D the gap question is about; `at` is when the AI asked it; `spaceId` keeps it in its project (US-25).
export type Question = { id: string; spaceId: string; pageId: string; doc: string; text: string; table?: string; letter?: Letter; at: string };
// What the BA did with a question. A question with no Answer is New; nothing is ever deleted.
// `by` = the doc (or the decided change to it) whose words the AI found the answer in (U9); `answer` is then the AI's line.
// 'To Write': the BA knows the answer but the doc doesn't say it yet; it stays open until a doc does. `askedAt` is when it moved to Waiting or To Write.
export type Answer = { status: 'Waiting' | 'To Write' | 'Answered' | 'Comes in a Later Doc' | 'Not Needed'; askedAt?: string; closedAt?: string; answer?: string; by?: { pageId: string; title: string; version?: number } };
// What the AI says a doc answers: an open question's id and the answer, in its own words (U9).
export type Found = { id: string; answer: string };
export type AskedQuestion = Question & Omit<Partial<Answer>, 'status'> & { status: 'New' | Answer['status'] };

// One row per learned function, or one per doc not learned yet (fn null).
export type FnRow = {
  id: string; // "<pageId>/<function name>", or the pageId for a doc not learned yet
  pageId: string;
  title: string;
  fn: string | null;
  state: PageState;
  learned: boolean;
  tickets: string[];
  purpose: string;
  owner: string | null; // who marked the doc as ready
  readyVersion: number | null;
  people: string[];
  changes: number;
};

// U13: one doc waiting for review on the app page. headline and the counts are missing until the check is done.
export type WaitingChange = { pageId: string; title: string; state: PageState; fromVersion: number; toVersion: number; editedAt: string; headline?: string; functionCount?: number; otherDocCount?: number };

// U14: one AI job (a reading, its gap questions, or a change check with both calls) and what it cost. `failed`: paid for,
// but no result (ai) or no function found (none).
// `tidiedBy`: a model tidied an answer the code couldn't read (its cost is in `usd`).
export type Usage = { at: string; spaceId: string; pageId: string; title: string; what: 'read' | 'gaps' | 'check'; model: string; usd: number; failed?: 'ai' | 'none'; tidiedBy?: string };

export type SpaceView = {
  changes: WaitingChange[];
  sampleLoaded: boolean;
  sawComment: boolean; // Get Started step 5: the app can't see Jira, so its button's click is saved
  functions: FnRow[];
  matrix: Matrix;
  changeLog: ChangeEntry[];
  questions: AskedQuestion[];
  budget: { used: number; cap: number };
  // This space's AI jobs, newest first, and this month's dollars: this space, other spaces, spent before the list started.
  usage: { rows: Usage[]; space: number; other: number; earlier: number };
};
