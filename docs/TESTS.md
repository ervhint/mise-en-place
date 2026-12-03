# TESTS: Mise en Place

*P5b draft, 21 Nov 2026, from the acceptance criteria in docs/PLAN.md §4. Results are filled in during P6 (each unit) and P7a. Checked 2 Dec 2026 against the prototype 3.87.0 (rule 27) and the new calendar; U10, U11 and U12 are cut, so their tests stay only as history.*

## How the tests run

- **unit:** Vitest, `npm test` on Laras's computer, with Forge mocked. GitHub Actions runs them again on `main`.
- **e2e:** after `forge deploy`, Claude in Chrome on the developer site (https://one-atlas-omwr.atlassian.net), in the sample's space, after a hard reload (Ctrl+Shift+R). No localhost.
- **golden:** a step of the golden path (PLAN §1). T-7.2 runs the whole path in one go.
- **review:** read the code, the words or the log. Nothing runs.
- **CI:** GitHub Actions.
- **Results:** ✅ pass · ❌ fail · ⏭ not run yet · — cut (its unit was cut). **Evidence:** a screenshot path in `internal/`, or one log line.
- **No test names the sample** (Laras, 21 Nov: the prepared docs will change). Unit tests make up their own small examples. Browser tests run on whatever sample is in use, and their expected answers (the key points: the gaps, the field with another name, the demo change and what it finds) are written once, in the sample's file (today docs/EXAMPLE-PROJECT.md). Swapping the sample changes that file, never this plan.
- **Rule 27 placeholders:** where the prototype shows a `{placeholder}`, the unit that replaces it (PLAN §4 rule 8) tests the real value. `test/resolvers.test.ts` expects `{pageTitle}` today; U1 changes that.
- **Any sample needs, for the golden path:** (1) one field called by another name in a doc nobody linked to it; (2) at least one gap in the CRUD Check; (3) one demo change that touches that unlinked function.
- **Test data:** the sample in use, on the developer site. Load Sample Data is tested in a new test space and Jira project, made only with Laras's OK.

## Units

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-0.1 | AC-0.1 | unit | `npm test` | every test runs with Forge mocked; all pass | ✅ | 21 Nov: 9/9 pass; `test/resolvers.test.ts` calls `listDocs` through the real resolver with storage and Confluence mocked |
| T-0.2 | AC-0.2 | unit | `buildMatrix` and `buildComment` on small made-up examples (not the sample docs) | letters in C R U D order, the gaps, the dictionary; the comment's parts come in order | ✅ | 21 Nov: `test/matrix.test.ts`, `test/comment.test.ts` |
| T-0.3 | AC-0.3 | CI | push to `main` | one job: `npm ci`, type check, `npm test` (+ `forge lint`); green | ✅ | 22 Nov: run 44928039315 on a159f62, green in 33 s (`npm ci`, type check, `npm test`); `forge lint` left out (needs a login, AGENTS.md Commands) |
| T-0.4 | AC-0.4 | review | read AGENTS.md as a new chat would | the test command and the architecture are there | ✅ | 21 Nov: AGENTS.md Commands and Architecture |
| T-1.1 | AC-1.1, US-01, US-08 | e2e golden | mark a sample doc ready; edit it in Confluence; Update; reload; open Docs in This Space | "Change to Review" under the title and in the list within a minute; See the Change's top line has the real versions, editor and time | ✅ | 3 Dec, 4.0.0: event arrived; status under the title and See the Change (real editor, time) |
| T-1.2 | AC-1.2, US-16 | e2e | edit the same page again before deciding | still one draft: "version <ready> → <newest>" | ✅ | 3 Dec: "version 2 → 4", one draft |
| T-1.3 | AC-1.3, US-18 | unit | send the edit event for a Writing page and for a Not Requirement Specs page | nothing stored; status unchanged | ✅ | 3 Dec: unit |
| T-1.4 | AC-1.4, N-5 | unit + e2e | a ready page with a newer version and no event (mock); then a real big page | Docs in This Space finds the newer version; "Change to Review" | ✅ | 3 Dec: unit; live too: app deployed without the trigger (4.1.0), page edited, status stayed Ready; with the trigger back (4.2.0), Docs in This Space showed "Change to Review" |
| T-1.5 | AC-1.5, US-17, N-8 | unit | mock 3 pages of results (250 + 250 + 10) | all 510 pages are listed | ✅ | 3 Dec: unit (250+250+10) |
| T-1.6 | AC-1.6 | e2e | See the Change → Show the Change on the Page | Confluence's compare view of the two real versions opens | ✅ | 3 Dec: compare view opens on versions 2 and 4 |
| T-1.7 | AC-1.7, PLAN §6 Q2 | e2e | with Laras's OK: a ready test page over 200 kB; edit it | whether the event arrived is written in PLAN §5; T-1.4 catches it if not | ✅ | 3 Dec: a 334 kB page: the event still arrived (status "Change to Review" from storage). The fallback (T-1.4) was not needed |
| T-1.8 | AC-1.8, US-25 | unit + e2e | learned docs in two spaces; open Mise en Place in one | Docs in This Space and every learned view show only that space's docs | ✅ | 3 Dec: second space TWO: Docs lists only its 2 pages; Function List shows nothing learned while CLINIC has ready docs |
| T-2.1 | AC-2.1, US-30 | e2e golden | test space and project (Laras's OK): Get Started → pick the project → Load Sample Data | the sample pages and one ticket each, linked both ways, nothing learned; step 1 ticked | ✅ | 4 Dec (5.0.0): a new empty space `MEPT` and a new empty Jira project `MEPT` (made with Laras's "do all"): 5 pages and 5 Story tickets MEPT-1 to MEPT-5, assigned to the person who clicked, each ticket linked to its page and each page to its ticket; step 1 ticked; nothing learned. Earlier half-runs in TWO + CLINIC and DESIGN also worked |
| T-2.2 | AC-2.2, US-32 | unit + e2e | unit: a made-up list of 3 pages given to Load Sample Data; run twice, then with one page missing. e2e: click Load Sample Data again; then delete one sample page and click again | nothing duplicated; only the missing page (and its ticket, if missing) is made | ✅ | unit: 3 made-up pages, run twice, one page missing (`test/sample.test.ts`). e2e (4 Dec): clicked again after Reset Everything: nothing new (TWO: 7 pages, 5 tickets, 3 links each). Then in `MEPT` the Book appointment page was moved to the trash and the click repeated: only that page was made again, 5 tickets stayed (MEPT-3 got a second link; the dead link stays) |
| T-2.3 | AC-2.3 | e2e | open the Jira project list | the site's real projects the person can create tickets in | ✅ | 4 Dec: the list showed CLINIC, CLSD, CX, DESIGN, EO, ENGS, FAC, HR, INV… (the site's real projects); one was picked and used |
| T-2.4 | AC-2.4 | unit | a made-up list of 3 pages; Jira refuses the 3rd ticket (mock) | the screen says what was made; a second click finishes, no duplicates | ✅ | unit: `test/sample.test.ts`: Jira refuses the 3rd ticket → made 2, left 1, error shown; second run finishes with no duplicates. Screen (4 Dec): a temporary build faked the refusal for project MEPT: the box "Couldn't Load All the Sample Data" showed with the reason and what to do; the sentence lacked a full stop after the reason: fixed (`space.tsx`), the fake removed and redeployed. Then the real build: one click finished, step 1 ticked, nothing duplicated (6 pages, 5 tickets). The fixed sentence itself was not looked at again (it needs a refusal) |
| T-2.5 | AC-2.5 | e2e | Load Sample Data in a space where the sample is already there | finds every sample page and ticket; makes nothing | ✅ | 4 Dec: Reset Everything, then Load Sample Data again on CLINIC in TWO: made nothing new |
| T-2.6 | AC-2.6 | review | compare the sample text in the code with the prepared docs Laras gave | the same words | ✅ | 4 Dec: Laras said she won't prepare docs, so the sample is the five accepted Clinic Booking pages. `src/sample.ts` was rewritten from their words on the site (without the test edits made to them since). Page `MEPT` loaded from it: all 5 pages match the CLINIC pages line by line (checked with a script in the browser) |
| T-3.1 | AC-3.1, US-02, US-04 | e2e golden | Docs in This Space → Mark as Ready on a sample doc → Yes, Read It | What the App Learned: one block per function, each with Table · Field · What It Does, its ticket and "Learned by the AI" | ✅ | 2 Dec, site: the 5 sample docs read by Forge LLM, last with Opus 5.5, one block per function with Table · Field · What It Does, its ticket and "Learned by the AI" |
| T-3.2 | AC-3.2, US-05 | e2e golden | learn the sample doc that names a field, then the one that calls it by another name (the sample's file (today docs/EXAMPLE-PROJECT.md)) | the AI links the two names to one field; Data Dictionary → Also Called shows it | ✅ | 2 Dec, site: Send reminder SMS linked to Patient / Phone number by itself; Data Dictionary Also Called "mobile" (Opus 5.5 copied "patient mobile") |
| T-3.3 | AC-3.3 | unit | page bodies with a Jira macro, with a `/browse/` link, and with no ticket | the tickets come from the page; none → "Linked ticket: —" | ✅ | `test/learn.test.ts`; site: CLINIC-1 to CLINIC-5 each on its function |
| T-3.4 | AC-3.4, US-04 | e2e | change a letter, remove a field, Save; on another doc, Cancel | saved as changed, with the version read, the real name and the date; Cancel saves nothing | ✅ | 2 Dec, site: Edit patient profile, Reads taken off Date of birth and Email removed → saved exactly that, version 1, Laras Ervintyana, Dec 2, 2026; Cancel on Cancel appointment kept it in Writing |
| T-3.5 | AC-3.5, N-2 | unit | the AI returns nothing / fails / takes too long (mock) | No Functions Found / Couldn't Read This Doc with Try Again; the doc stays in Writing | ✅ | `test/learn.test.ts`; site: Clinic Booking Home → No Functions Found |
| T-3.6 | AC-3.6, US-40 | unit + e2e | one reading; open the app page | this month's spend grows by the call's cost; the budget line shows it | ✅ | `test/learn.test.ts`; site: budget line $0.00 → $0.15 of $15.00 after the readings |
| T-3.7 | AC-3.7, US-41, N-4 | unit | spend = cap; Mark as Ready | AI Budget Used Up; no AI call made | ✅ | `test/learn.test.ts`; site: cap set to $0.10 for the test → banner and "AI Budget Used Up" at Mark as Ready, no AI call; cap back to $15 |
| T-3.8 | AC-3.8 | unit | a doc that names tables only (mock AI answer) | table-level rows; Data Dictionary says "Not in the doc." | ✅ | `test/learn.test.ts`; site: Book appointment "Doctor" table row shows "Not in the doc." |
| T-3.9 | AC-3.9, N-3 | review | both models read every sample doc once | the pick and the cost per reading are in PLAN §5 | ✅ | 2 Dec: Haiku 5.5, Sonnet 5.5, Opus 5.5 each read the 5 sample docs once (PLAN §5, 2 Dec row); the pick is Laras's |
| T-3.10 | AC-3.10, US-06, US-21, US-23 | e2e golden | learn every sample doc; open CRUD Matrix, Data Dictionary, Function List, CRUD Check | the key points in the sample's file (today docs/EXAMPLE-PROJECT.md) show: its gaps, and the field the unlinked doc calls by another name. Other cells may differ | ✅ | 2 Dec, site: 5 docs learned; CRUD Check: Delete Missing for Appointment and Patient; Phone number Also Called "mobile" |
| T-3.11 | AC-3.11, Shapes S2 | unit | two made-up docs, each with a function called "Search" | both stay in the CRUD Matrix, Function List and Data Dictionary | ✅ | `test/matrix.test.ts` |
| T-3.12 | AC-3.12, Shapes S3 | e2e | with Laras's OK: a test page in another layout (plain prose, or Confluence's Product Requirements template); Mark as Ready | the AI finds its functions and the data each one uses | ✅ | 2 Dec, site (Laras: "do whatever still left"): test page "Library loans (T-3.12 test page)" in the test space MEPT, laid out like Confluence's Product Requirements template (user stories in a table, no field list) → 2 functions, Borrow a book and Return a book, with Copy, Loan and Member account and their letters; saved there |
| T-4.1 | AC-4.1, US-51 | e2e golden | learn a sample doc; open Questions From the AI | the AI's questions are in New; "From the Doc" links the page | ✅ | site 2 Dec: Book appointment → 5 questions in New, "From the Doc" = the page |
| T-4.2 | AC-4.2, US-06 | e2e | after every sample doc is learned | gap questions link to the CRUD Check searched for their table; no question twice | ✅ | unit (`test/questions.test.ts`); site: gap questions link to CRUD Check, none repeated after all 5 docs (23 questions, 20 a page, 2 pages)  |
| T-4.3 | AC-4.3 | unit | a question in Waiting; learn another doc | it stays in Waiting and isn't asked again | ✅ | unit |
| T-4.4 | AC-4.4, N-9 | unit | 1,000 questions and answers (mock storage) | one key each; 20 a page in each section | ✅ | unit (1,000 questions and answers, one key each) |
| T-4.5 | AC-4.5, US-25 | unit | questions in two spaces (mock storage); open Questions From the AI in one | only that space's questions, gap questions included | ✅ | unit |
| T-5.1 | AC-5.1, US-08, US-09 | e2e golden | make the sample's demo change (the sample's file (today docs/EXAMPLE-PROJECT.md)); Update; See the Change | What Changed: the AI's headline and before → after rows from the real versions | ✅ | 2 Dec (7.14.0): Register patient v1 → v2 (the sample's demo change, made through the REST API): headline from the AI; rows "Phone number · Required: No → Yes", "Phone number · Format", "Phone number · Error message when empty" |
| T-5.2 | AC-5.2, US-09 | unit + e2e golden | unit: the lookup on a made-up matrix (a field used by name, by another name, and by table only); e2e: the sample's demo change | unit: every function that uses the field, by any of the three; e2e: the Functions Affected written in the sample's file (today docs/EXAMPLE-PROJECT.md), each with its ticket and letters, the unlinked one included | ✅ | unit (`test/change.test.ts`: by name, by another name, by table) · e2e 2 Dec: Edit patient profile (CLINIC-2, R U), Register patient (CLINIC-1, C), Send reminder SMS (CLINIC-4, called "mobile number", the unlinked one) |
| T-5.3 | AC-5.3, US-09 | e2e golden | the same draft | a line and a Check for each function; Maybe Affected holds the AI's guesses, each with how it relates | ✅ | 2 Dec: a line and a Check for each of the 3; Maybe Affected (1): Book appointment, CLINIC-3, with how it relates |
| T-5.4 | AC-5.4, US-41, N-5 | unit | the AI fails; the budget is used up before the first call and between the two calls | Couldn't Check the Edit with Try Again; AI Budget Used Up, edit kept, checked when there is budget again | ✅ | unit (AI fails → Try Again; budget used before the check → held, checked when Docs in This Space opens with budget; budget between the calls → held, no half draft) |
| T-5.5 | AC-5.5, US-16 | unit + e2e | a second edit before deciding | one draft, checked again from the ready version to the newest | ✅ | unit + e2e 2 Dec: a second edit (v3, Email required) before deciding → "Checking the Edit…" window, then one draft from version 1 → 3 |
| T-5.6 | AC-5.6, US-13 | unit | the change check's answer | it holds the doc's functions after the change; no extra AI call | ✅ | unit: the draft holds the doc's functions after the change; 2 AI calls in all |
| T-5.7 | AC-5.7, N-3 | review | the golden path's change | its cost is in PLAN §5; the golden path stays under $0.50 | ✅ | 2 Dec: about $0.05 a check on Opus 5.5 (PLAN §5); golden path ≈ 5 × $0.014 + $0.05 ≈ $0.12, under $0.50 |
| T-5.8 | AC-5.8, Shapes S4 | unit | a made-up change to two fields in two tables (mock AI answer) | each What Changed row names its field; Functions Affected covers both fields | ✅ | unit (two fields in two tables) · e2e 2 Dec: Phone number and Email in one draft, every row names its field, Functions Affected covers both |
| T-5.9 | AC-5.9, Shapes S5 | unit + review | a made-up function that reads and updates the changed field | its row keeps both letters; the look was drawn and approved first | ✅ | unit (Send invoice keeps R and U) · e2e: Edit patient profile shows R U "Reads, Updates"; the look approved by Laras 2 Dec ("yes") |
| T-6.1 | AC-6.1, US-12 | e2e | See the Change → Who Is Informed | the real assignees (now and before) and watchers; assignees ticked | ⏭ | |
| T-6.2 | AC-6.2 | review + e2e | the Figma drawing first; then 40 people on 15 tickets (mock) | easy to read, as drawn | ⏭ | |
| T-6.3 | AC-6.3, US-11, US-14, US-20 | e2e golden | pick a Why; Post to N Jira Tickets; open the unlinked function's ticket in Jira | one comment like the preview, posted as the BA, with the Why and an @mention of each ticked person | ⏭ | |
| T-6.4 | AC-6.4, N-7 | unit | the 2nd of 3 tickets fails; Try Again | "Posted on 2 of 3"; the retry posts only the failed one; no ticket twice | ⏭ | |
| T-6.5 | AC-6.5, US-13, US-15, US-19 | unit + e2e golden | finish the post; also Tell Nobody on another change | one Change Log row each; the doc's functions are the new ones; ready version moved; "Ready, Watching for Changes" | ⏭ | |
| T-6.6 | AC-6.6, US-13 | unit | a made-up change that adds a letter to a field | the CRUD Matrix and the CRUD Check show it at once | ⏭ | |
| T-6.7 | AC-6.7, US-15 | e2e | Decide Later | nothing posted or learned; the draft waits in Docs in This Space | ⏭ | |
| T-6.8 | AC-6.8, US-23, US-24, US-25, N-9 | unit + e2e | open Traceability and the Function List; 1,000 change log rows in two spaces (mock storage) | real people and owner; one key per row; only this space's rows show | ⏭ | |
| T-6.9 | AC-6.3, N-6 | unit | call every resolver with Forge mocked | only Post and Load Sample Data write to Jira | ⏭ | |
| T-6.10 | AC-6.9, US-10 | unit | remove one function, add one Maybe Affected, post | exactly the tickets left get a comment; "Also affected" matches | ⏭ | |
| T-7.1 | AC-7.1, US-31, N-1 | e2e golden | Reset Everything (development only); open Mise en Place | Get Started opens; the ticks come from real data; one button per step | ⏭ | |
| T-7.2 | AC-7.2 | e2e golden | the whole golden path, steps 1–9 | everything works; every text comes from the docs (AI), the app, Confluence or Jira, or an approved label (internal/TEXT-SOURCES.md) | ⏭ | |
| T-7.3 | AC-7.3 | review + e2e | the menu, and the code | no Prototype Controls; Reset Everything only in the development environment; a search of `src/` finds no `{placeholder}` on a screen | ⏭ | |
| T-7.4 | AC-7.4, N-8 | unit | 100 learned docs (mock storage) | the app page answers in under 5 s, reading in batches | ⏭ | |
| T-8.1 | AC-8.1, US-50 | e2e | Rovo chat: ask whether the sample's demo change touches one function | an answer from the matrix and the change log, with links | ⏭ | |
| T-8.2 | AC-8.2 | e2e | ask something the matrix doesn't know | "I don't know", and who marked the doc ready | ⏭ | |
| T-8.3 | AC-8.3 | unit | call every agent action with Forge mocked | none writes to storage, Confluence or Jira | ⏭ | |
| T-8.4 | AC-8.4 | review | the core's code | nothing in the core calls Rovo | ⏭ | |
| T-9.1 | AC-9.1, US-51 | e2e | a change that answers an open question; decide it | shown as answered by the change; new questions in New | ⏭ | |
| T-9.2 | AC-9.2, US-51 | e2e | a question in Waiting for the Client; post a change on its ticket | "waiting for the client" shows the way Laras picked | ⏭ | |
| T-9.3 | AC-9.3, US-51 | unit + e2e | unit: an open question and a made-up doc that answers it (mock AI answer); a Closed question too. e2e: learn a doc that answers an open question | the answered question moves to Closed and names the doc; nothing is deleted; Closed questions are left as they are; the reading makes no extra AI call | ⏭ | |
| T-10.1 | AC-10.1, US-52 | e2e | the golden path's change | the places in other ready docs that still say the old thing, with links and fixes | — | cut 2 Dec (PLAN §4) |
| T-10.2 | AC-10.2 | review | the extra cost | written in PLAN §5 | — | cut 2 Dec (PLAN §4) |
| T-11.1 | AC-11.1, US-53 | e2e | Apply on a one-sentence fix | a new page version with the fix | — | cut 2 Dec (PLAN §4) |
| T-11.2 | AC-11.1 | unit | the edit event for the app's own edit | not counted as a new change | — | cut 2 Dec (PLAN §4) |
| T-12.1 | AC-12.1, US-54 | e2e | fix a cell on the CRUD Matrix | saved with who and when; nobody told | — | cut 2 Dec (PLAN §4) |
| T-12.2 | AC-12.1 | unit | read the doc again after a fix | the fix is kept | — | cut 2 Dec (PLAN §4) |

## P7 checks

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-P7.1 | N-1 | e2e golden | production deploy; install link on a second, clean site; Get Started → golden path | works the same as on the developer site | ⏭ | |
| T-P7.2 | N-12 | e2e | every screen at 1440px, 1024px and 375px | no sideways page scroll; nothing cut off | ⏭ | |
| T-P7.3 | N-8 | e2e | the big sample set (PLAN §4, Before P7a) | every list pages through; the app page opens in under 5 s; the cost per reading is noted | ⏭ | |
| T-P7.4 | all | review | `/code-review` and `spec-review` | findings fixed or listed | ⏭ | |
| T-P7.5 | N-10 | review | `/security-review`; the manifest | no outside hosts and no secrets; findings fixed or listed | ⏭ | |
| T-P7.6 | all | e2e golden | the demo script once, as a judge would | fits a video under 5 minutes | ⏭ | |
| T-P7.7 | US-25 | review | read the README's setup instructions | they say: "Use one Confluence space per project." | ⏭ | |

## Latest run results

Nothing run yet.
