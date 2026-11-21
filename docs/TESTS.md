# TESTS: Mise en Place

*P5b draft, 21 Nov 2026, from the acceptance criteria in docs/PLAN.md §4. Results are filled in during P6 (each unit) and P7a.*

## How the tests run

- **unit:** Vitest, `npm test` on Laras's computer, with Forge mocked. GitHub Actions runs them again on `main`.
- **e2e:** after `forge deploy`, Claude in Chrome on the developer site (https://one-atlas-omwr.atlassian.net), in the Clinic Booking space, after a hard reload (Ctrl+Shift+R). No localhost.
- **golden:** a step of the golden path (PLAN §1). T-7.2 runs the whole path in one go.
- **review:** read the code, the words or the log. Nothing runs.
- **CI:** GitHub Actions.
- **Results:** ✅ pass · ❌ fail · ⏭ not run yet. **Evidence:** a screenshot path in `internal/`, or one log line.
- **Test data:** the 5 CLINIC pages and tickets (docs/EXAMPLE-PROJECT.md). Load Sample Data is tested in a new test space and Jira project, made only with Laras's OK.

## Units

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-0.1 | AC-0.1 | unit | `npm test` | every test runs with Forge mocked; all pass | ⏭ | |
| T-0.2 | AC-0.2 | unit | `buildMatrix` on the 5 clinic docs; `buildComment` on the example draft | gaps are Patient D and Appointment D; the comment's parts come in order | ⏭ | |
| T-0.3 | AC-0.3 | CI | push to `main` | one job: `npm ci`, type check, `npm test` (+ `forge lint`); green | ⏭ | |
| T-0.4 | AC-0.4 | review | read AGENTS.md as a new chat would | the test command and the architecture are there | ⏭ | |
| T-1.1 | AC-1.1, US-01, US-08 | e2e golden | mark Register patient ready; edit it in Confluence; Update; reload; open Docs in This Space | "Change to Review" under the title and in the list within a minute; See the Change's top line has the real versions, editor and time | ⏭ | |
| T-1.2 | AC-1.2, US-16 | e2e | edit the same page again before deciding | still one draft: "version <ready> → <newest>" | ⏭ | |
| T-1.3 | AC-1.3, US-18 | unit | send the edit event for a Writing page and for a Not Requirement Specs page | nothing stored; status unchanged | ⏭ | |
| T-1.4 | AC-1.4, N-5 | unit + e2e | a ready page with a newer version and no event (mock); then a real big page | Docs in This Space finds the newer version; "Change to Review" | ⏭ | |
| T-1.5 | AC-1.5, US-17, N-8 | unit | mock 3 pages of results (250 + 250 + 10) | all 510 pages are listed | ⏭ | |
| T-1.6 | AC-1.6 | e2e | See the Change → Show the Change on the Page | Confluence's compare view of the two real versions opens | ⏭ | |
| T-1.7 | AC-1.7, PLAN §6 Q2 | e2e | with Laras's OK: a ready test page over 200 kB; edit it | whether the event arrived is written in PLAN §5; T-1.4 catches it if not | ⏭ | |
| T-1.8 | AC-1.8, US-25 | unit + e2e | learned docs in two spaces; open Mise en Place in one | Docs in This Space and every learned view show only that space's docs | ⏭ | |
| T-2.1 | AC-2.1, US-30 | e2e golden | test space and project (Laras's OK): Get Started → pick the project → Load Sample Data | the sample pages and one ticket each, linked both ways, nothing learned; step 1 ticked | ⏭ | |
| T-2.2 | AC-2.2, US-32 | unit + e2e | click Load Sample Data again; then delete one sample page and click again | nothing duplicated; only the missing page (and its ticket, if missing) is made | ⏭ | |
| T-2.3 | AC-2.3 | e2e | open the Jira project list | the site's real projects the person can create tickets in | ⏭ | |
| T-2.4 | AC-2.4 | unit | Jira refuses the 3rd ticket (mock) | the screen says what was made; a second click finishes, no duplicates | ⏭ | |
| T-2.5 | AC-2.5 | e2e | Load Sample Data in the Clinic Booking space | finds the 5 pages and CLINIC-1 to CLINIC-5; makes nothing | ⏭ | |
| T-2.6 | AC-2.6 | review | compare the sample text with the 5 pages on the developer site | the same words | ⏭ | |
| T-3.1 | AC-3.1, US-02, US-04 | e2e golden | Docs in This Space → Mark as Ready on Send reminder SMS → Yes, Read It | What the App Learned: one block per function, each with Table · Field · What It Does, its ticket and "Learned by the AI" | ⏭ | |
| T-3.2 | AC-3.2, US-05 | e2e golden | learn Register patient, then Send reminder SMS | "patient mobile" is linked to Patient · Phone number; Data Dictionary → Also Called shows it | ⏭ | |
| T-3.3 | AC-3.3 | unit | page bodies with a Jira macro, with a `/browse/` link, and with no ticket | the tickets come from the page; none → "Linked ticket: —" | ⏭ | |
| T-3.4 | AC-3.4, US-04 | e2e | change a letter, remove a field, Save; on another doc, Cancel | saved as changed, with the version read, the real name and the date; Cancel saves nothing | ⏭ | |
| T-3.5 | AC-3.5, N-2 | unit | the AI returns nothing / fails / takes too long (mock) | No Functions Found / Couldn't Read This Doc with Try Again; the doc stays in Writing | ⏭ | |
| T-3.6 | AC-3.6, US-40 | unit + e2e | one reading; open the app page | this month's spend grows by the call's cost; the budget line shows it | ⏭ | |
| T-3.7 | AC-3.7, US-41, N-4 | unit | spend = cap; Mark as Ready | AI Budget Used Up; no AI call made | ⏭ | |
| T-3.8 | AC-3.8 | unit | a doc that names tables only (mock AI answer) | table-level rows; Data Dictionary says "Not described in the doc" | ⏭ | |
| T-3.9 | AC-3.9, N-3 | review | both models read the 5 sample docs once | the pick and the cost per reading are in PLAN §5 | ⏭ | |
| T-3.10 | AC-3.10, US-06, US-21, US-23 | e2e golden | learn all 5 sample docs; open CRUD Matrix, Data Dictionary, Function List, CRUD Check | gaps are Patient D and Appointment D; Send reminder SMS reads the phone number | ⏭ | |
| T-4.1 | AC-4.1, US-51 | e2e golden | learn a sample doc; open Questions From the AI | the AI's questions are in New; "From the Doc" links the page | ⏭ | |
| T-4.2 | AC-4.2, US-06 | e2e | after all 5 docs | gap questions link to the CRUD Check searched for their table; no question twice | ⏭ | |
| T-4.3 | AC-4.3 | unit | a question in Waiting; learn another doc | it stays in Waiting and isn't asked again | ⏭ | |
| T-4.4 | AC-4.4, N-9 | unit | 1,000 questions and answers (mock storage) | one key each; 20 a page in each section | ⏭ | |
| T-4.5 | AC-4.5, US-25 | unit | questions in two spaces (mock storage); open Questions From the AI in one | only that space's questions, gap questions included | ⏭ | |
| T-5.1 | AC-5.1, US-08, US-09 | e2e golden | edit Register patient: phone number required, digits only; Update; See the Change | What Changed: the AI's headline and before → after rows from the real versions | ⏭ | |
| T-5.2 | AC-5.2, US-09 | unit + e2e golden | the lookup on the 5 learned docs for Phone number | Register patient, Edit patient profile and Send reminder SMS, each with its ticket and letter | ⏭ | |
| T-5.3 | AC-5.3, US-09 | e2e golden | the same draft | a line and a Check for each function; Maybe Affected: Book appointment, with how it relates | ⏭ | |
| T-5.4 | AC-5.4, US-41, N-5 | unit | the AI fails; the budget is used up before the first call and between the two calls | Couldn't Check the Edit with Try Again; AI Budget Used Up, edit kept, checked when there is budget again | ⏭ | |
| T-5.5 | AC-5.5, US-16 | unit + e2e | a second edit before deciding | one draft, checked again from the ready version to the newest | ⏭ | |
| T-5.6 | AC-5.6, US-13 | unit | the change check's answer | it holds the doc's functions after the change; no extra AI call | ⏭ | |
| T-5.7 | AC-5.7, N-3 | review | the golden path's change | its cost is in PLAN §5; the golden path stays under $0.50 | ⏭ | |
| T-6.1 | AC-6.1, US-12 | e2e | See the Change → Who Is Informed | the real assignees (now and before) and watchers; assignees ticked | ⏭ | |
| T-6.2 | AC-6.2 | review + e2e | the Figma drawing first; then 40 people on 15 tickets (mock) | easy to read, as drawn | ⏭ | |
| T-6.3 | AC-6.3, US-11, US-14, US-20 | e2e golden | Why: Found in Testing; Post to 3 Jira Tickets; open CLINIC-4 in Jira | one comment like the preview, posted as the BA, with the Why and an @mention of each ticked person | ⏭ | |
| T-6.4 | AC-6.4, N-7 | unit | the 2nd of 3 tickets fails; Try Again | "Posted on 2 of 3"; the retry posts only the failed one; no ticket twice | ⏭ | |
| T-6.5 | AC-6.5, US-13, US-15, US-19 | unit + e2e golden | finish the post; also Tell Nobody on another change | one Change Log row each; the doc's functions are the new ones; ready version moved; "Ready, Watching for Changes" | ⏭ | |
| T-6.6 | AC-6.6, US-13 | unit | a change that adds D on Email (Figma version 13) | the CRUD Matrix and the CRUD Check show it at once | ⏭ | |
| T-6.7 | AC-6.7, US-15 | e2e | Decide Later | nothing posted or learned; the draft waits in Docs in This Space | ⏭ | |
| T-6.8 | AC-6.8, US-23, US-24, US-25, N-9 | unit + e2e | open Traceability and the Function List; 1,000 change log rows in two spaces (mock storage) | real people and owner; one key per row; only this space's rows show | ⏭ | |
| T-6.9 | AC-6.3, N-6 | unit | call every resolver with Forge mocked | only Post and Load Sample Data write to Jira | ⏭ | |
| T-6.10 | AC-6.9, US-10 | unit | remove one function, add one Maybe Affected, post | exactly the tickets left get a comment; "Also affected" matches | ⏭ | |
| T-7.1 | AC-7.1, US-31, N-1 | e2e golden | Reset Everything (development only); open Mise en Place | Get Started opens; the ticks come from real data; one button per step | ⏭ | |
| T-7.2 | AC-7.2 | e2e golden | the whole golden path, steps 1–9 | everything works; every text comes from the docs (AI), the app, Confluence or Jira, or an approved label (internal/TEXT-SOURCES.md) | ⏭ | |
| T-7.3 | AC-7.3 | review + e2e | the menu, and the code | no Prototype Controls; Reset Everything only in the development environment | ⏭ | |
| T-7.4 | AC-7.4, N-8 | unit | 100 learned docs (mock storage) | the app page answers in under 5 s, reading in batches | ⏭ | |
| T-8.1 | AC-8.1, US-50 | e2e | Rovo chat: "Does the phone-number change touch my function?" | an answer from the matrix and the change log, with links | ⏭ | |
| T-8.2 | AC-8.2 | e2e | ask something the matrix doesn't know | "I don't know", and who marked the doc ready | ⏭ | |
| T-8.3 | AC-8.3 | unit | call every agent action with Forge mocked | none writes to storage, Confluence or Jira | ⏭ | |
| T-8.4 | AC-8.4 | review | the core's code | nothing in the core calls Rovo | ⏭ | |
| T-9.1 | AC-9.1, US-51 | e2e | a change that answers an open question; decide it | shown as answered by the change; new questions in New | ⏭ | |
| T-9.2 | AC-9.2, US-51 | e2e | a question in Waiting for the Client; post a change on its ticket | "waiting for the client" shows the way Laras picked | ⏭ | |
| T-10.1 | AC-10.1, US-52 | e2e | the golden path's change | the places in other ready docs that still say the old thing, with links and fixes | ⏭ | |
| T-10.2 | AC-10.2 | review | the extra cost | written in PLAN §5 | ⏭ | |
| T-11.1 | AC-11.1, US-53 | e2e | Apply on a one-sentence fix | a new page version with the fix | ⏭ | |
| T-11.2 | AC-11.1 | unit | the edit event for the app's own edit | not counted as a new change | ⏭ | |
| T-12.1 | AC-12.1, US-54 | e2e | fix a cell on the CRUD Matrix | saved with who and when; nobody told | ⏭ | |
| T-12.2 | AC-12.1 | unit | read the doc again after a fix | the fix is kept | ⏭ | |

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
