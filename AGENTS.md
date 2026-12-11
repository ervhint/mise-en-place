# AGENTS.md

**Mise en Place**: Codegeist 2026 entry (Atlassian Forge hackathon on Devpost). Solo: Laras.
Deadline: Wed 23 Dec 2026, 03:00 WIB (Tue 22 Dec, 12:00 PST). Aim to submit Mon 21 Dec.

## Read first

- Workflow: `HACKATHON-WORKFLOW-V18.md` (gitignored; V18 since 2 Dec). Its localhost, Vercel and Supabase steps don't apply: brief §10 wins.
- Brief: `internal/codegeist-2026.md`. Where the two disagree on stack, deploy or testing, **brief §10 wins**.
- The idea: `internal/codegeist-2026-final-idea.md`, and the logic of every step: `internal/codegeist-2026-logic.md`. Both are from 19 Nov, before the plan: where they disagree with docs/PLAN.md, the plan wins.
- Progress: `PROGRESS.md`. Plan, units and decisions log: `docs/PLAN.md`. Test plan: `docs/TESTS.md`.

## Stack (brief §10)

- Forge app: `manifest.yml` + UI Kit (`@forge/react`) + TypeScript. Custom UI only where UI Kit can't do it.
- Backend: Forge resolvers. The screen only calls `invoke()`. Secrets only in `forge variables --encrypt`.
- Storage: Forge storage (KVS / Custom Entity Store / Forge SQL). No Supabase.
- AI: Forge LLM (`@forge/llm`), on a queue, with a per-site budget cap. Rovo agent (`rovo:agent`) for "ask it first".
- No localhost and no `forge tunnel`. Each change: `forge deploy` (development) → check on the developer site.
- Tests: Vitest with `@forge/api` / `@forge/bridge` mocked, plus `forge lint`.

## Product rules (every chat, every unit)

- **What a judge understands first (Laras, 5 Dec; docs/PLAN.md §5):** Mise en Place follows a change through the data into docs nobody linked. The other Codegeist 2026 drift apps only compare a doc with the tickets someone already linked to it (Driftwise, SYNTRA, TraceGate, TraceGuard, DriftGuard AI, Accord; code read 5 Dec). The one-line pitch: "When one requirement doc changes, Mise en Place finds the other functions that use the same data, even in docs nobody linked, and tells their people on Jira." Every screen, the app page's first view, the README, the Devpost text and the demo video lead with this moment (the unlinked function found under another name). Other features come after it, as "how it knows." Never trade this away or bury it.

- **One space is one project (US-25).** Everything in Mise en Place belongs to its space: the docs, what the app learned (matrix, dictionary, function list, traceability, CRUD Check), the questions, the change log, the sample data, and what the AI reads and finds. Another project never mixes in or gets flagged by a change. Only the AI budget is per site. The setup instructions (README, P7) must say: "Use one Confluence space per project." (DESIGN §5, round 10; test T-P7.7.)
- **AI budget cap per site, per month (a Forge variable per environment):** $15 on the developer site (development), $3 on each judge's site (production). It shows in the app page's top line: "AI used on this site this month: $x of $y".
- **Shapes for any project (docs/PLAN.md §3):** the sample has one function per doc, one ticket per function and a demo change to one field; real projects don't. A doc can have several functions; a function is known by its page and its name; the AI reads any doc layout; a change can touch several fields, and each What Changed row names its field; an affected function keeps all its letters; how many tickets a function has is PLAN §6 Q17. Never shape data or a screen around the sample's counts.

## Accounts and sites

- Developer (demo) site: https://one-atlas-omwr.atlassian.net (expires 12 Feb 2027). Development and testing only.
- Never install the app on a real company site.
- GitHub: `ervhint/mise-en-place` (private), remote `origin`. `main` pushed (first commit e8d3b3b, 21 Nov 2026).
- Atlassian Developer Space: `mise-en-place` (create the Forge app inside it). Payment method: added 21 Nov 2026 (Laras), so Forge LLM calls can run.
- Forge app ID: `69aa4cf1-a004-42d8-a189-364a12496433` (created 2026-11-19 in Developer Space `mise-en-place`; template `confluence-space-page-ui-kit`). Installed on the developer site's Confluence (development).
- Example project (docs/EXAMPLE-PROJECT.md), created 2026-11-19 via the site's REST API from Laras's signed-in tab:
  - Confluence space **Clinic Booking** (key `CLINIC`, id 6029316, home page 6029561). Pages: Register patient 5931011, Edit patient profile 6127617, Book appointment 6160385, Send reminder SMS 6193153, Cancel appointment 6225921.
  - Jira project **Clinic Booking** (key `CLINIC`, id 10202, company-managed Kanban, lead Laras). Stories CLINIC-1 to CLINIC-5, each with a remote link to its page; each page links its ticket.
- App page on the site: Clinic Booking → Space apps → "Mise en Place (Development)". "Engineering Support" is Atlassian's demo space and isn't ours.

## Commands (verified only)

- Laras runs Forge commands in **cmd**, not PowerShell.
- Installed: Node 24.22.1, Forge CLI 15.1.0, gitleaks 8.30.1.
- Pre-commit hook: `.git/hooks/pre-commit` runs `gitleaks git --pre-commit --redact --staged --verbose`. Never skip it.
- From the agent's shell, Forge runs through cmd: `cmd //c "forge <command>" < /dev/null`.
- Tests: `npm test` (Vitest 5, `vitest run`). Tests live in `test/`. `test/setup.ts` mocks `@forge/kvs` (in memory, emptied before each test), `@forge/api` (`requestConfluence` / `requestJira` are `vi.fn()`; each test sets the answer) and `@forge/bridge`. `@forge/resolver` runs as it is (it only routes calls); `test/resolvers.test.ts` shows how to call a resolver like a screen does. Add `@forge/llm` and `@forge/events` mocks to `test/setup.ts` when U1/U3 add those packages.
- **Tests never use the prepared sample docs** (the clinic pages, tickets, people in `src/mock.ts` or docs/EXAMPLE-PROJECT.md). Laras will change the sample. Each test makes up its own small example; browser tests on the site are the only place the sample is used.
- Before every unit report and commit: `npx tsc -p . --noEmit`, `npm test` and `forge lint` all pass.
- GitHub Actions: `.github/workflows/test.yml`, one job on pushes to `main`: `npm ci`, type check, `npm test`. **No `forge lint` in CI:** the Forge CLI needs a login for every command except a few, and `lint` isn't one of them (checked in the CLI's code, 21 Nov). It runs locally instead.
- Type check: `npx tsc -p . --noEmit` (covers `src` and `test`; `tsconfig.json` must not set `noEmit`: Forge's bundler needs output).
- Lint: `forge lint`.
- Deploy: `forge deploy --non-interactive -e development`.
- Install (done once): `forge install --non-interactive --site one-atlas-omwr.atlassian.net --product confluence -e development`. The first try failed with an unexpected error; the second worked.
- **One install for both products (11 Dec):** `manifest.yml` has `app.compatibility` (Confluence required, Jira optional), so Confluence and Jira share one installation and one storage; before, the Rovo agent in Jira read an empty Jira-only storage. Forge allows only one required product, so Jira is an unticked box on the install screen. Add Jira to an install: `forge install --non-interactive --site <site> --product jira -e <env>` (joins it, data kept). Uninstall Jira first, then Confluence. Development, staging and production are all moved.
- Forge's own AI guidance from the template (UI Kit component list, no `<div>`, `DynamicTable` not `Table`): `internal/forge-template-AGENTS.md`.

## Architecture (U0, 21 Nov 2026)

What each unit builds into. "Now" is in the code; the rest is planned, with the unit that adds it. Check each Forge detail (scope, event, limit) in the docs when its unit starts.

**Files**
- `src/index.ts`: the entry points the manifest names (`handler`, `bylineProps`; later the trigger and the queue worker).
- `src/resolvers/index.ts`: every call a screen makes with `invoke()`. The screens never call Confluence, Jira or the AI themselves.
- `src/store.ts`: the only file that reads or writes Forge storage (keys below).
- `src/types.ts`: the shapes the resolvers and screens share. `src/comment.ts`: the Jira comment (`buildComment`).
- `src/mock.ts` is gone (U6 deleted the last of it). `src/jira.ts` also holds U6's `peopleOn` (assignees now and before, watchers), `assigneesOf` (Traceability) and `addComment`.
- `src/matrix.ts` (U3): `buildMatrix`. Functions are keyed `<pageId>/<name>` (Shapes S2) and keep the order given: docs A to Z by title, each doc's functions in its own order.
- `src/ai.ts` (U3): `askAI`, the one function every AI call goes through. It checks this month's spend against the cap, calls Forge LLM (`MODEL`, now `claude-opus-5-5`, Laras's pick 2 Dec), and adds the real cost from a price table per model.
- `src/learnDoc.ts` (U3): the queue worker. Reads the page body (`getPageBody`), its Jira keys (`ticketsIn`) and this space's project memory, asks the AI through the `save_functions` tool, cleans the answer (C/R/U/D only, the page's own tickets, one row per field) and stores the job.
- U9 (in `src/learnDoc.ts`): `openQuestions`, `keepAnswered`, `closeAnswered`, `addQuestions`. The reading and the change check get this space's open questions and answer through `answered`; Learn closes them at Save, a change at the decision (`decide` in the resolvers), with `by` (page, title, version) on the answer. `waitingFor` (resolvers) gives each ticket's comment its doc's Waiting questions (`buildComment`'s `waiting`).
- `src/events.ts` (U1): the page-updated trigger; `noticeEdit` starts the change check.
- `src/checkEdit.ts` (U5): the change check on the queue: `startCheck` (queue it, or hold it for the budget), `checkEdit` (two AI calls: `save_change`, then `save_impact`), `lookup` (the matrix lookup by field, other name or table, all letters kept). `aiJobs` (the queue) lives here.
- `src/agent.ts` (U8): `readProject`, the Rovo agent's one action (GET, read only). It asks Confluence as the person for the spaces they can see and returns, per space: ready docs (link, readyBy), functions, tickets, data with letters, not-learned docs, the Change Log, the Waiting questions. The agent's prompt is `src/rovo/prompt.txt`.
- `src/changes.ts` (U13): `waitingChanges`, the docs waiting for review (Change to Review, held, failed, still checking), newest edit first, for the app page's Changes to Review (`SpaceView.changes`). `getPageView` also gives the draft `docTitles` (page id → title, read each time, never stored) so See the Change can name the doc a function comes from.
- `src/events.ts` (8 Dec, links-only edits): before a check, `noticeEdit` compares the ready version and the new one with the Jira links taken out (`words`); when only links changed, no AI call: each function keeps its kept tickets, loses removed ones, and gets a new ticket whose Jira title names it (`titlesOf` in `src/jira.ts`), else every function of the doc gets it; the doc stays Ready at the new version.
- `src/learnDoc.ts` (8 Dec): every AI answer goes through `answerOf`, in four steps (Laras): (1) every prompt ends with `LIST_RULE` ("Fill each list as a list, never as text."); (2) `args`, the free cleaner, reads lists the AI wrote as text, at any depth; (3) when the answer is still not usable (its own test per call: the reading's `functions` is a list; the gap `questions`; the change's `changes`; the second call has a line for at least one affected function), Sonnet (`TIDY_MODEL`) gets only the messy answer and the form and may only move the content into it; (4) when even that isn't usable, the job fails (Couldn't Read / Couldn't Check) and the raw answer goes to `forge logs` ("The AI's answer could not be read"). `list` (a non-list is empty) and `text` read the answer's parts. `src/comment.ts` never writes an empty line (Jira shows it as "Unsupported text").
- Cheaper AI calls (8 Dec): every doc goes to the AI as plain text (`docText` in `src/confluence.ts`: one line per heading, paragraph, list item and table row, cells split by " | "); a change check gets only the questions about the doc's data (`questionMemory(spaceId, about)`: its own, those of docs that use one of its tables, and the CRUD Check questions about its tables); a reading still gets them all (AC-9.3).
- `src/ai.ts` (U14): `askAI(req, paid)` adds each call's cost to the job's tally; `record` saves one `usage:` row per job (a reading, its gap questions, a change check with both calls), never stopping the job.
- `src/frontend/*.tsx`: UI Kit screens (Shared components below). The app page (space.tsx) loads the latest on every menu click (`pick`), and asks again every 3 s while a row says Checking the Edit…; `endStuckCheck` (resolvers) turns a check older than 5.5 minutes (past the worker's 300 s, review 9 Dec) into Couldn't Check the Edit on both the app page and the window.
- No Jira (11 Dec): when `listJiraProjects` fails on page open, the app page shows only "Add Jira to Use Mise en Place" with the install link (`INSTALL` in space.tsx), no menu.

**Storage keys** (Forge KVS, one key per record, docs/PLAN.md §3). Every record except `spend:` carries its `spaceId` (one space is one project, US-25).

| Key | Holds | Now / unit |
| --- | --- | --- |
| `page:<pageId>` | the page record: space, title, status, ready version, who and when, its functions (rows), its draft | now (U1: carries `spaceId`; the list of pages is a key-prefix query on `page:`, the old `pages` key is gone) |
| `change:<time>:<pageId>` | one Change Log row, with its `spaceId` and `pageId` | now (U6) |
| `question:<uuid>` · `answer:<questionId>` | one AI question (its space, doc or table+letter) · what the BA did with it | now (U4; replace `answers`) |
| `job:<pageId>` | one learn job: waiting / done / failed (`none`, `ai`, `budget`); the functions and the version read. A change check is kept on the page record instead (`edit`, `checkAt`, `draft`) | now (U3) |
| `spend:<yyyy-mm>` | dollars spent on this site this month | now (U3) |
| `usage:<time>:<uuid>` | one AI job (U14): its space, doc, what (read, gaps, check), model, dollars, failed (ai, none), `tidiedBy` when Sonnet tidied its answer; never deleted, like the spend | now (U14, 8 Dec) |
| `notReq` | page ids in Not Requirement Specs | now; U1 adds the space |
| `sample:<spaceId>` | the Jira project picked, tickets and pages made (by title), `done`, `made` (the app created that Jira space, 8 Dec) | now (U2; `sampleLoaded` is gone) |
| `flags`, `changeLog` | old prototype keys | gone (U6, U7); `resetAll` no longer deletes them |

**Resolvers** (screen calls, `src/resolvers/index.ts`)
- Security (review, 9 Dec): `pageOf` takes the page a window is opened on (Forge's context, trusted), or a page the payload names only after checking it as the person (`getPageInfo` with asUser must work) and that it is in the context's space; `answerQuestion` only takes this space's questions (`store.getQuestion`). A checked edit stores no second copy of unchanged functions (`draft.fns` empty, `nextReady` falls back), and a failed save becomes Couldn't Check the Edit.
- Now (U13): `getSpaceView` returns `changes`; the app page opens on Changes to Review, and the menu has four groups (Changes, Docs, How It Knows, Try It).
- Now: `getPageView`, `readPage`, `saveLearned`, `postDraft`, `closeDraft`, `retryCheck`, `listDocs`, `getSpaceView`, `loadSampleData`, `setNotReq`, `answerQuestion`; development only: `resetAll` (U7: it does nothing unless `getAppContext().environmentType` is DEVELOPMENT; `resetPage` is gone). Now (U6): `postDraft` takes `{ keys, told, mentions, all, why, pageUrl }` and posts one `buildComment` per ticket (skips tickets already in `draft.posted`); `getPageView` fills `draft.people` from Jira and `draft.reviewer` from the signed-in user each time (never stored); `postDraft` and `closeDraft` log the decision and make the doc's functions what the edit says (`nextReady`). `setFlags` and the `postFails` switch are gone.
- Now (U3): `readPage` puts a learn job on the queue and returns at once; the window calls `getJob` every 3 s, and a job waiting over 5.5 minutes (past the worker's 300 s) counts as failed (Forge's 25 s limit, N-2). `getPageView` says `budgetUsed`. `saveLearned` takes `{ fns }`. Now (U5): an edit puts a change check on the same queue (`{ pageId, kind: 'change' }`); while it runs the page is in review with no draft and the window shows "Checking the Edit…", asking `getPageView` every 3 s; a check over 5.5 minutes becomes Couldn't Check the Edit; `retryCheck` queues it again; a held edit is checked when Docs in This Space opens with budget left.

**Triggers** (U1, built 3 Dec in `src/events.ts`; `noticeEdit` is shared with `listDocs`; `src/confluence.ts` asks Confluence for one page or one person): `trigger` module on `avi:confluence:updated:page`. It acts only on a page whose record is Ready (or already has a change to review); Writing and Not Requirement Specs pages are left alone. `listDocs` also compares each ready page's version, so an edit whose event never came is still found (N-5).

**Queue** (U3, built): queue `ai-jobs`, consumer `ai-jobs-consumer` → function `ai-worker` (`index.worker`, `timeoutSeconds: 300`): learn a doc, or check an edit (`kind: 'change'`, U5). A reading takes 30–60 s; a check about a minute. U10 (4 Dec): the check's second call also gets, from the other ready docs of the affected functions (newest version), only the lines that name the changed data by any of its names (`linesNaming`), up to `LINES_MAX` (40,000 characters; most affected functions first, then A to Z); it returns `places` (`Draft.places`, section 3 of See the Change; `placesRead`/`placesOf` only when the limit stopped it). No extra AI call. A doc Confluence can't give is skipped.

**AI** (U3, built): `@forge/llm` (`chat`), with the manifest's `llm` module (`model: [claude]`); deployed as major version 6 and upgraded on the developer site (Confluence and Jira). Text only. Every call goes through `src/ai.ts`. Cost per reading (T-3.9, 2 Dec): Haiku 5.5 $0.0015, Sonnet 5.5 $0.006, Opus 5.5 $0.014. A change check on Opus 5.5: about $0.05 (T-5.7).

**Scopes** (8 Dec: `manage:jira-configuration` added for Get Started's new Jira space, `createSampleProject` in `src/jira.ts`; only a Jira admin can use it): now `storage:app`, `read:page:confluence`, `read:user:confluence`, `read:confluence-content.summary` (U1; the last one is required by the page-updated event), `read:space:confluence` (U8, the agent's space list; deployed 8.0.0 and upgraded on the site 3 Dec). U2 added `write:page:confluence`, `read:jira-work`, `write:jira-work` (built, not yet deployed). Planned: the Confluence user read scope for real names (U3); Jira `read:jira-work` (U2 project list and tickets; later watchers, history), `write:jira-work` (U2 tickets and links; U6 comments), `read:jira-user` (U6 people). Each new scope needs `forge install --upgrade` on the developer site.

**Forge variables**: `AI_CAP_USD`, the AI cap per site per month: `15` in development (set 2 Dec), `3` in production (set 8 Dec; unset also means 3). `forge variables set -e <env> AI_CAP_USD <n>`, then deploy. Not a secret. No other variables or secrets so far.

**No outside hosts**: the manifest has no `external` fetch; doc text goes only to Forge LLM (N-10).

## Rules (copied from the workflow)

- **Rule 19:** use Claude in Chrome for all browser work: research, reading pages, checking the app on the site, screenshots, testing. Never the built-in browser pane or Playwright. During research only look: never sign in, submit forms or change anything. If Chrome isn't connected, say so and ask before using anything else.
- **Rule 24:** write every answer to the user simply. Answer first, then only the details needed. Short sentences, everyday words, one idea per sentence. Explain a technical term the first time. Keep file names, commands and code exact. When explaining a fix, a plan or a choice: what's wrong, then what you'll change, then a small example of the result (e.g. the new lines as they will look). Name things plainly, not "that table". If Laras doesn't understand, explain again in simpler words, not the same ones.
- **Rule 23:** UI labels in Title Case; sentences in sentence case. Written in the text, not with CSS.
- **Rule 27:** on every prototype screen and mock, a value that changes is a `{placeholder}` in curly braces, camelCase (`{functionName}`, `{editorName}`, `{date}`), never a made-up name, number or date. Fixed text is real copy. Examples from the plan or the sample (the clinic, its people and fields) never appear as mock values. Form hints say what to type, never `{…}`. Seed and demo data in P6/P7 hold real-looking values.
- **Rule 20:** the repo is Laras's alone. No `Co-Authored-By` or "Generated with Claude Code" lines in commits or PRs. Commit with Laras's own git identity.
- **Rule 15:** Laras approves every commit and push (files, message, branch shown first).
- **Rule 16:** `ponytail` for all code: the simplest solution that works, no extras. Naming it doesn't load it: load the `ponytail` skill (Skill tool) before writing any code in a chat.
- **Rule 25:** one shared component per job. Before making any UI piece, check **Shared components** below and search the code. If one almost fits, add a prop; never write a second version. Add every new shared component to the list in the same chat.
- **Rule 26:** load the skills for the work, in every chat (Skill tool; naming a skill doesn't load it). If one is missing, say so in one line and use the fallback. List below.

## Skills (rule 26)

- All code, every phase: `ponytail`.
- Every UI change, from P4 on: `better-interface` (it loads the six `better-*` parts). Check the change before telling Laras it's done; don't ask first. Fix what it finds, but ask first if a fix would change a look Laras approved.
- P5 Plan: `/to-tickets`.
- P6 Build: `tdd`, `codebase-design` (once, for the architecture), `clean-code`; `/simplify` if the code feels bloated. (`supabase` skills don't apply: Forge storage, brief §10.)
- P7 Test + ship: `/code-review`, `/security-review`.
- Mockups in Figma: `figma-use` + `figma-generate-design` (and `figma-create-new-file` for a new file).

## Shared components (rule 25)

All in `src/frontend/ui.tsx` unless named. UI Kit's own Button, Select, Textfield, Checkbox and DynamicTable are used directly; never wrap them twice.

| Name | Path | Use |
| --- | --- | --- |
| `PageWindow` | `src/frontend/window.tsx` | The one window for a page (mark as ready, review). Takes a `pageId`; opened from Docs in This Space on the app page (`space.tsx`, in UI Kit's Modal) |
| `Notice` | ui.tsx | A window step that is only a message (success, warning, error, info) + Close, and maybe one primary action (Try Again) |
| `Buttons` | ui.tsx | The button row at the end of every window: right-aligned, primary last |
| `Muted` | ui.tsx | Small grey helper text |
| `LetterTag` / `Letters` | ui.tsx | One C/R/U/D tag / a function's letters (or "—") |
| `StateTag` | ui.tsx | A doc's state as a tag (Writing, Ready, Watching for Changes…) |
| `KindTag` | ui.tsx | Changed/Added/Removed tag |
| `tableEnd` | ui.tsx | Box style around a UI Kit table: cancels the empty space under its last row |
| `card`, `sunken`, `page` | ui.tsx | Box styles: bordered card, grey box, app page width |
| `SideMenu` | ui.tsx | The menu inside the app page: groups of items, the chosen one blue |
| `AiTag` | ui.tsx | Purple tag on what the AI wrote or read ("Written by the AI", "Learned by the AI", "The AI's Guess") |
| `LinkButton` | ui.tsx | A button that looks like a link, for "just look" actions (See What It Learned, See in Data Dictionary, See What the AI Did) |
| `usd` | ui.tsx | Dollars as the BA reads them: "$0.14", or "less than $0.01" |
| `buildComment` | `src/comment.ts` | The Jira comment (ADF), shared by the preview and the real post |
- Laras's past-company habits ("Ready for build", one tester, Excel specs) are for the story and the demo only. Never app settings or examples in the app. The app must work for any company.
