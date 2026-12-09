# PLAN: Mise en Place

Codegeist 2026 entry. Name: **Mise en Place** (French kitchen phrase, "everything in its place"). Tagline (Laras, 9 Dec): "A good analyst treats requirements as the heart of the project. Mise en Place keeps them whole, so nothing lives only in someone's head."
Sources: the final idea and the logic of every step are in `internal/` (not committed).

## 1. Context and golden path

### Problem
When a requirement changes after the work has started, the person who wrote it (a BA, a product owner or a PM) is the only one who remembers which functions use the changed data. So everyone asks them, and functions nobody linked by hand get missed.

### User
Whoever writes the requirements in Confluence: a BA, a product owner or a PM. It also helps the programmers and testers who build and test from them in Jira.

### What's new (the differentiator)
- **It finds the functions nobody linked.** The app learns from the docs which function creates, reads, updates or deletes which data (a CRUD matrix). When a ready doc changes, it looks down the matrix and finds every function the change touches, not only the ones someone linked.
- **It remembers, and the BA still decides.** Nothing is posted and nobody is notified until the BA reviews the change.
- Closest neighbours (none does the whole thing): Jira Planner (before the build only), WikiFix, easeRequirements AI (hand-made links, on request), Allstacks (outside Atlassian), suspect links.
- Found in P3 research (2026-11-19): Confluence's own **Rovo "Summarize changes"** writes prose about page changes, but only when a reader asks. It skips macros, images and links, finds no affected functions, and tells no Jira ticket. Atlassian Community answers (Oct 2025) say to build that yourself with Automation plus a Rovo agent. So the gap holds, but the demo and the submission must say how we differ: the summary is pushed, field-level, includes the unlinked functions, and is posted per ticket. Details: docs/DESIGN.md §5.

### Golden path (agreed 2026-11-19; updated 21 Nov, chat 08; checked 2 Dec against the prototype 3.87.0: same steps; the clinic names are sample data, which rule 27 allows; example in docs/EXAMPLE-PROJECT.md)
The journey a judge follows on their own site. Example: a **Clinic Booking** project, with its own Confluence space and Jira project (key CLINIC). There are five requirement pages, each linked to one ticket: *Register patient* (CLINIC-1, creates the phone number, optional), *Edit patient profile* (CLINIC-2, updates it), *Book appointment* (CLINIC-3), *Send reminder SMS* (CLINIC-4, reads it as "patient mobile"; nobody linked it to the phone number), and *Cancel appointment* (CLINIC-5).

1. Install the app. Open the space → Space apps → Mise en Place. It opens on **Get Started** because nothing is learned yet. Click "Load Sample Data": the Clinic Booking pages and tickets appear, linked.
2. Docs → **Docs in This Space**: every page with its status ("Writing"). Click **Mark as Ready** on *Send reminder SMS* → "Is This Doc Ready?" → "Yes, Read It". The AI reads it, knowing the rest of the project, and shows **What the App Learned** (Learned by the AI): it reads Appointment and Patient ("patient mobile"). Save. Under the page title: "Mise en Place: Ready, Watching for Changes".
3. Mark the other four pages ready the same way. The AI links "patient mobile" to Phone number by itself (Data Dictionary, "Also Called"); nobody is asked.
4. **What the App Has Learned**: the CRUD Matrix shows all five functions; the CRUD Check shows that nothing deletes a Patient or an Appointment. **Questions From the AI** turns those gaps and what the docs don't say into questions; pick "Ask the Client" on one.
5. Edit *Register patient* in Confluence: Phone number becomes required, digits only. Click Update.
6. The status becomes "Change to Review" (under the title and in Docs in This Space). Click **See the Change**.
7. **The wow:** What Changed (before → after, link to Confluence's compare view) and 3 Functions Affected, including *Send reminder SMS*, which nobody linked: the rule "skip the SMS if there's no mobile" may not be needed anymore. *Book appointment* is only under **Maybe Affected** (The AI's Guess): it reads the Patient, not the phone number, so it is told only if the BA adds it.
8. Pick why: "Found in Testing". Click "Post to 3 Jira Tickets".
9. Open CLINIC-4 in Jira: one comment with the exact changes, the link, the line for this ticket, what to check, the other tickets, and an @mention. The Change Log records the decision, and the app learns the new version.

After the golden path (Should): ask the app's Rovo agent "Does the phone-number change touch my function?". It answers from the matrix and the change log. The core never needs Rovo.

Timing: five AI readings plus one change check; the video cuts the waits. The app doesn't promise a reading time (US-03 removed).

### Mapping to judging criteria and prizes

| Criterion (20% each) | What answers it |
| --- | --- |
| Technological implementation | Works on the judge's own empty site: Load Sample Data, real Confluence page events, Jira comments and @mentions, Forge LLM on a queue, Forge storage, a per-site AI cap, a Rovo agent. The matrix and the lookup are the app's own, not a wrapper |
| Design | Lives where people already work: the item under the page title, the review window, the ticket comment, the matrix page. Native UI Kit; one polished hero view: the review |
| Potential impact | One persona (whoever writes the requirements), one painful moment (a requirement changes mid-build). Before: the BA remembers and tells everyone. After: one click, and every affected ticket knows, including the unlinked ones |
| Innovation | A CRUD matrix learned from the docs (not found in any product), used to find unlinked functions, with the BA's review. Jira Planner covers before the build; this covers during |
| Presentation | A real BA's story, the phone-number example, and the moment it finds a function nobody linked |
| **Category** | Apps for Software Teams |
| **Bonus: Best Agents** | `rovo:agent` with read-only actions over the matrix and the change log ("ask it first") |

Not aimed for: Atlassian MCP, Teamwork Graph, Marketplace (a listed app can't be shared by install link).

### Scope (MoSCoW)

| | What |
| --- | --- |
| **Must** (the core, end to end first) | 1 Learn (with the CRUD check), 2 Find, 3 Review, 4 Tell, the matrix page (read-only), Load Sample Data (pages and tickets only, nothing learned), the per-site AI cap, 6 Anything missing (the AI's questions; Must since 21 Nov) |
| **Should** (after the core, one at a time) | 5 Ask it first (Rovo agent). ~~7 The old thing (layer 1)~~ cut 2 Dec |
| **Could** (only if time) | ~~8 Apply (layer 2), 9 Fix the matrix on its page~~ cut 2 Dec |
| **Won't** (the video's "what's next") | The old thing, Apply and Fix the matrix (cut 2 Dec: no days left, §4); bigger drafts (test cases, sections, ER diagrams); Word or Excel docs on the ticket; finding testers from a Tester field or test tickets; Confluence live docs (pages only for now, §5); a project as one part of a shared space (a page tree), for teams with several projects in one space (DESIGN §5, round 10) |
| **Never** | Reading a function list a team writes itself; connecting a team's own "ready" status |

### Rules the app keeps
1. It wakes up only when a doc becomes ready, or a ready doc changes. People can ask the agent any time.
2. Nothing is posted and nobody is notified until the BA clicks the post button.
3. The AI is a clone of the BA inside the project: it reads every doc and change with the project memory, and writes what the BA reads (what it learned, the change, the questions, Maybe Affected). The sure Functions Affected come from a lookup in the matrix the AI built. The app writes no content of its own (chat 08).
4. The doc stays the truth.
5. The AI budget has a cap per site.
6. It doesn't force a team's flow: "Ready" is one click; no statuses, sprints or roles needed.
7. ~~Whoever can edit the doc can mark it ready, review and post its changes.~~ Removed 20 Nov (US-22 removed): anyone who can open Mise en Place can mark ready and post.

### Open questions
1. ~~The tagline~~ Done 9 Dec (Laras): "A good analyst treats requirements as the heart of the project. Mise en Place keeps them whole, so nothing lives only in someone's head." Words to avoid (other entries use them): drift, trace, context, memory, gaps, evidence, guard.
2. Test early: does the page-updated event arrive for a big page? (A vendor reports events over 200 kB are dropped.)
3. Model test: the cheaper model against the stronger one on learning the sample docs.
4. The cap numbers for the build site and for each judge's site.
5. The exact words and screens: the item under the title, the review window, the post button.
6. ~~Who sees what under the title~~ Decided 2026-11-19, then dropped 20 Nov with US-22: everyone sees the status; anyone who can open Mise en Place can act.
7. What the app shows when a site's AI budget runs out in the middle of a change.
8. ~~Where Load Sample Data creates things~~ Decided 2026-11-19: pages in the space where the app page was opened; tickets in a Jira space the judge picks (§5).
9. Before P6: a Developer Space with a payment method on the Atlassian developer account (Forge LLM has no free allowance).

*21 Nov (P5): the questions still open moved to §6, each with the unit that answers it.*

## 2. Non-functional

*P5, 21 Nov 2026. Each line is checked by the tests in the last column (docs/TESTS.md).*

| ID | What | Measure | Checked by |
| --- | --- | --- | --- |
| N-1 | Works on a judge's empty site | After the install, Get Started → Load Sample Data → the golden path works with no setup except picking a Jira project | T-7.1, T-P7.1 |
| N-2 | No screen hangs on the AI | Every screen call answers within Forge's 25 s. AI work runs on a queue, and the screen shows progress. A sample doc's reading shows its result within 60 s. Every reading or check ends within 3 minutes: a result, or "Couldn't…" with Try Again | T-3.5, T-5.4 |
| N-3 | AI cost | The golden path (one reading per sample doc + 1 change check) costs under $0.50 on the chosen model. U3 and U5 write the real cost per reading and per check in §5 | T-3.9, T-5.7 |
| N-4 | The cap holds | No AI call starts once this month's spend on the site reaches the cap. The cap is a Forge variable per environment: $15 a month on Laras's build site (development) and $3 a month on each judge's site (production), decided 21 Nov | T-3.7 |
| N-5 | No edit is lost | An edit whose event never arrives (a page over 200 kB, the app was down) is found when Docs in This Space opens. An edit made while the budget is used up is kept and checked when there is budget again | T-1.4, T-5.4 |
| N-6 | Nobody is told without the BA | Only Post writes comments to Jira, and only Load Sample Data creates tickets. Nobody is @mentioned unless the BA ticked them | T-6.3, T-6.9 |
| N-7 | No double post | Try Again posts only the tickets that failed | T-6.4 |
| N-8 | Big projects | With 1,000 pages, 100 functions, 1,000 fields and 35 tables: every list shows 20 rows a page, the CRUD Matrix 10 tables at a time, Docs in This Space lists every page, and the app page opens in under 5 s with 100 learned docs | T-1.5, T-7.4, T-P7.3 |
| N-9 | Storage limits | No stored value grows with the project: one Forge storage key per page, change log row, question and answer (Forge allows 240 KiB per value) | T-4.4, T-6.8 |
| N-10 | Data stays in Atlassian | Doc text goes only to Forge LLM. No outside hosts in the manifest, no secrets in the code | T-P7.5 |
| N-11 | Easy for everyone | Every action works with the keyboard and shows a focus ring. Text contrast is at least 4.5:1 (UI Kit's colours). Labels are in Title Case (rule 23) | `better-interface` in every unit |
| N-12 | Screen widths | Checked at 1440px and 1024px inside Confluence. At 375px the page doesn't scroll sideways, as far as UI Kit allows (Confluence sets the width, DESIGN §6b) | T-P7.2 |
| N-13 | Tests pass | `npm test`, the type check and `forge lint` pass before every unit report and every commit. GitHub Actions runs them again on `main` | every unit |

## 3. Data entities

*Everything the app keeps is in Forge storage (KVS), one key per record (N-9). Page text, versions, tickets, people and comments stay in Confluence and Jira; the app keeps only their ids.*

**One space is one project** (Laras, 21 Nov; story US-25). Every record belongs to its space. Mise en Place shows, learns and finds only inside its own space: another project's docs never show up, and never get flagged by a change. Only the AI spend is counted per site, because it's the bill (§6 Q8).

```mermaid
erDiagram
    PAGE_RECORD ||--o{ FUNCTION : "learned by the AI"
    FUNCTION ||--o{ ROW : "uses"
    PAGE_RECORD ||--o| DRAFT : "change to review"
    DRAFT ||--o{ AFFECTED : "found"
    PAGE_RECORD ||--o{ CHANGE_ROW : "decided"
    PAGE_RECORD ||--o{ QUESTION : "asked by the AI"
    QUESTION ||--o| ANSWER : "what the BA did"
```

| Entity | Key | Holds | Written in |
| --- | --- | --- | --- |
| Page record | `page:<pageId>` | its space (§6 Q8), title, status, ready version, who marked it ready and when, its functions, its draft | U1, U3, U5, U6 |
| Function | inside the page record | name, what it does, its Jira tickets (from the page's own links; how many: §6 Q17). A doc can have several functions (Figma version 18). A function is known by its page and its name (Shapes S1, S2) | U3 (AI), U6 |
| Row | inside a function | table, field (empty when the doc names only the table), letters C/R/U/D, another name the doc uses | U3 (AI), U6 |
| Draft | inside the page record | versions from → to, editor, time; the AI's headline and before → after rows, each naming its field (Shapes S4); the doc's functions after the change; Functions Affected (from the matrix) with the AI's line and check; Maybe Affected (the AI's guess); the people (from Jira); the tickets already posted | U1, U5, U6 |
| Change log row | `change:<time>:<pageId>` | its space, when, doc, versions, headline, why, who decided, tickets told, Posted or Nobody Told | U6 |
| Question | `question:<id>` | its space, the AI's words, its doc (or its table, for a CRUD Check gap), when it was written | U4, U9 |
| Answer | `answer:<questionId>` | Waiting / Answered / Comes in a Later Doc / Not Needed, asked on, closed on, the client's answer | built in 3.78; one key each from U4 |
| AI job | `job:<pageId>` | learn or change; waiting, done or failed; the result | U3, U5 |
| AI spend | `spend:<yyyy-mm>` | dollars spent on this site this month | U3 |
| Not Requirement Specs | `notReq` | the page ids the BA moved there | built in 3.75 |
| Sample | `sample:<spaceId>` | the Jira project picked, the pages and tickets made | U2 |

- **Worked out on every request, not stored:** the CRUD Matrix, Data Dictionary, CRUD Check gaps, Function List and Traceability. They come from the page records (`buildMatrix`).
- **Prototype keys that go:** `flags` (U7), `sampleLoaded` (U2), `changeLog` (U6, becomes `change:` keys), `answers` and `answered` (U4, become `answer:` keys).
- A record saved in an older shape counts as not learned, as today (`current()` in `src/resolvers/index.ts`).

### Shapes for any project (22 Nov, U0)

The sample has one function per doc, one ticket per function, and a demo change that touches one field. Real projects don't, so the data follows these rules. Each unit that rebuilds a part follows them; the prototype still has the sample's shape (last column). No built page changes because of them: the two spots that may look different (S5, S6) are drawn for Laras first.

| # | Rule | Unit | The prototype today |
| --- | --- | --- | --- |
| S1 | A doc can have several functions | U3 (AC-3.1) | one function per page record |
| S2 | A function is known by its page and its name, not by its name alone: two docs can both have a "Search" | U3 (AC-3.11) | `buildMatrix` keys functions by name, so one of two same-named functions disappears |
| S3 | The AI reads any doc layout: plain prose, user stories, tables, Confluence's own templates, not only the sample's Purpose / Steps / Field table / Rules. "What It Does" is the AI's one line about the function | U3 (AC-3.12) | one `{functionPurpose}` per function |
| S4 | A change can touch several fields in several tables. Each What Changed row names its field ("Phone number · Required: No → Yes"), and the matrix lookup runs for every changed field | U5 (AC-5.8) | rows are `{changedItem}`: `{oldValue}` → `{newValue}`, without the field's name; one `change.data` per draft |
| S5 | An affected function keeps every letter it has on the changed data (for example reads and updates it). How its row shows two letters is drawn for Laras first | U5 (AC-5.9) | one letter per affected function |
| S6 | How many Jira tickets a function has (none, one or several): §6 Q17 | U3, U6 | one ticket per function, and the ticket key is the function's ID |

## 4. Build phases and units

*P5, 21 Nov 2026; checked 2 Dec against the prototype 3.87.0 (rule 27) and a new calendar. The units use the workflow's own format (P5a). `/to-tickets` is installed; the units already follow its rules (Depends on = the blocking edges), so it wasn't run again.*

### How every unit is built
1. One unit per chat (workflow rule 14). Load `ponytail`, write the tests first (`tdd`), build, run `better-interface` on every UI change, and show Laras every new app word before `forge deploy`. Then check it on the developer site with Claude in Chrome (Ctrl+Shift+R after a deploy).
2. **Each unit deletes the mock data and the Prototype Control it replaces.** When a unit is done, nothing it touched is pretend. Its "Replaces" line names what goes.
3. **The AI writes every sentence about the docs** (§1 rule 3). The app stores, connects, counts and shows. The sure Functions Affected come from a lookup in the matrix, never from the AI.
4. Every AI call goes through one function: it checks the site's budget first and adds the real cost after (from U3). AI work runs on a Forge queue, and the screen asks for the result every few seconds (Forge's 25 s limit).
5. Design for real data: check every screen with 0, 1 and 1,000 items (fields, functions, docs, people).
6. Unit tests mock Forge (`@forge/api`, `@forge/bridge`, `@forge/kvs`, and `@forge/llm` and `@forge/events` once they're added). Browser tests run on the developer site, in the sample's space. No test names the sample: unit tests make up their own examples, and browser tests take their expected answers from the sample's file (today docs/EXAMPLE-PROJECT.md) (docs/TESTS.md, How the tests run).
7. Follow §3 Shapes for any project: nothing is shaped around the sample's counts (one function per doc, one ticket per function, one field per change).
8. Rule 27: the prototype shows every value as a `{placeholder}`, real site values included. Each unit puts the real value back on the screens it makes real, with the right word for one and for many ("1 Ticket", "2 Tickets"), and deletes the placeholder. Drawings for Laras use placeholders too, never the sample's names. U7 checks that none is left (AC-7.3). Which unit makes which placeholders real (prototype 3.87.0):

| Unit | Placeholders it makes real |
| --- | --- |
| U1 | `{pageTitle}` everywhere (`PAGE` in `src/resolvers/index.ts`); See the Change's top line (`{fromVersion}`, `{toVersion}`, `{editorName}`, `{editedAt}`); the counts and search text in Docs in This Space |
| U2 | the Jira list `{jiraSpaceKey} ({jiraSpaceName})` |
| U3 | What the App Learned and every learned view (function, table and field names, `{functionPurpose}`, `{otherName}`, `{ticketKey}`); the Ready window line (`{readyVersion}`, `{baName}`, `{readyDate}`); the budget line (`{usedAmount}`, `{capAmount}`); the doc counts, the table pager, `+{moreCount} more`, `Version {readyVersion}`, the learned views' search text |
| U4 | Questions From the AI: `{aiQuestion}`, the counts, the dates, `{clientAnswer}`, the search text |
| U5 | See the Change sections 1–2: `{changeHeadline}`, `{changedItem}`, `{oldValue}` → `{newValue}`, `{impactLine}`, `{whatToCheck}`, `{howItRelates}`, the counts, `Show {moreCount} More` |
| U6 | the people (`{assigneeName}`, `{watcherName}`, the reviewer); the Post button and the posting windows (`{ticketCount}`, `{ticketKeys}`, `{postedCount}`, `{personNames}`); the comment preview (so it is the real post again, AC-6.3); the Change Log; Changes Posted |
| U7 | none left |

### Build phases

| Build phase | Units | What Laras can test at the end |
| --- | --- | --- |
| A. Setup | U0 | `npm test` and GitHub Actions are green |
| B. Real pages and tickets | U1, U2 | Load Sample Data makes the linked pages and tickets. Editing a ready page turns it into "Change to Review" with the real versions |
| C. Learn with the AI | U3, U4 | Mark the sample docs ready: the AI learns them, and the matrix, dictionary, function list, CRUD Check and questions are real |
| D. Find, Review, Tell | U5, U6, U9 | Make the sample's demo change: See the Change finds the function nobody linked, Post puts one comment on each ticket in Jira, and the AI checks the open questions against the change and against each new doc it learns |
| E. Ready for a judge | U7 | Get Started on an empty space, nothing pretend anywhere. **Checkpoint: the golden path works end to end** |
| F. After the core (Should) | U8, U10 (cut 2 Dec, back 4 Dec) | The Rovo agent; See the Change lists the places in other ready docs that still say the old thing |
| F2. The judge sees the change first (Must, added 6 Dec) | U13 | The app page opens on Changes to Review; the learned screens sit under How It Knows; a function from another doc says "From Another Doc" |
| G. Only if time (Could) | ~~U11, U12~~ cut 2 Dec | — |

### Order and calendar

| # | Unit | Target (WIB) | Model · effort (workflow §9) |
| --- | --- | --- | --- |
| 1 | U0 Test setup and architecture | done Sun 22 Nov | Opus 5.5 · high (the architecture; Fable isn't available to Laras) |
| 2 | U1 Notice real edits | Thu 3 Dec | Sonnet 5.5 · medium |
| 3 | U2 Load Sample Data | Fri 4 Dec | Sonnet 5.5 · medium |
| 4 | U3 Learn a doc with the AI | Sat 5 – Sun 6 Dec | Opus 5.5 · medium |
| 5 | U4 The AI's questions at Learn | Mon 7 Dec | Sonnet 5.5 · medium |
| 6 | U5 Check the change with the AI | Tue 8 – Wed 9 Dec | Opus 5.5 · medium |
| 7 | U6 Post to Jira, and the matrix follows | Thu 10 – Fri 11 Dec | Sonnet 5.5 · medium |
| 8 | U9 Questions follow the docs and the changes | Sat 12 Dec | Opus 5.5 · medium (changes the AI's prompts at Learn and at the change check, like U3 and U5; was Sonnet until 3 Dec) |
| 9 | U7 Ready for a judge | Sun 13 Dec | Opus 5.5 · medium (browser checks) |
| 10 | U8 Ask It First (Rovo agent) | Mon 14 Dec, only if U7 is accepted | Sonnet 5.5 · medium |
| 11 | U10 The Old Thing: places that still say it | Fri 4 – Sat 5 Dec (back 4 Dec; U0–U9 were done by 3 Dec) | Opus 5.5 · medium (changes the AI's prompt at the change check, like U5 and U9) |
| 12 | U13 The app page opens on the change | Mon 7 – Tue 8 Dec (added 6 Dec) | Sonnet 5.5 · medium (screens only: no AI prompt, no new storage) |
| — | The install link on a second site (§6 Q14) and the big sample set (For P7, below) | Tue 15 Dec | Opus 5.5 · medium (browser checks) |
| — | ~~U11, U12~~ | cut 2 Dec: Won't (the video's "what's next") | — |

Then P7a test (Wed 16 – Fri 18 Dec, G6), P7b ship (Sat 19 – Sun 20 Dec, G7), and submit on Mon 21 Dec. Hard deadline: Wed 23 Dec, 03:00 WIB; Mon 21 – Wed 23 Dec is the spare time. The golden path should work by Sun 13 Dec (the brief's calendar said about 12 Dec).

*New calendar, 2 Dec: U1 was due 23 Nov, and 23 Nov – 2 Dec went to the rule 27 rework. Each unit keeps the days it had (1 day up to 3h, 2 days for 4–5h); there were no days left for U10, U11 and U12. 4 Dec: U0–U9 were done by 3 Dec, about 10 days ahead, so U10 is back (decisions log 2026-12-04); U11 and U12 stay cut.*

**Why this order**
- U1 and U2 need no AI, so they don't wait for the payment method. U1 also answers the riskiest question first: does Confluence's edit event really arrive? (§6 Q2). Every later step listens to it. (PROGRESS, chat 08: the first build unit reads the real change from the page versions.)
- Then the golden path in its own order: Learn (U3, U4), Find (U5), Tell (U6), the questions after a change (U9), and the judge's start (U7).
- US-51, the AI's questions, is a Must since 21 Nov (Laras: "it's the heart of everything"): U4 at Learn, U9 after a change. U9 keeps its number but is built before U7.
- The one Should left, the Rovo agent (the Best Agents bonus), comes after the checkpoint. U10 (Should) was cut on 2 Dec and is back on 4 Dec; U11 and U12 (Could) stay cut.
- **Timebox (workflow rule 5):** P6 runs Thu 3 – Tue 15 Dec. From Sat 12 Dec (80% of P6), start no Should until U7 is accepted. If U7 isn't accepted by Mon 14 Dec, U8 is cut too, and the core is finished first.

### U0 — Test setup and architecture  (Must · setup)
Covers: none (every unit needs it)      Screens: none      Depends on: none      Est: 2h
Acceptance (Given/When/Then):
- AC-0.1 Given the repo, when `npm test` runs, then Vitest runs every test with `@forge/api`, `@forge/bridge`, `@forge/kvs` and `@forge/resolver` mocked, and all pass.
- AC-0.2 Given the code already there, when the tests run, then `buildMatrix` gives each function's letters per table in C R U D order, the gaps and the data dictionary, and `buildComment` gives the comment's parts in order, so a change to either fails a test. Each test makes up its own small example; no test uses the prepared sample docs (Laras, 21 Nov: they will change).
- AC-0.3 Given a push to `main`, when GitHub Actions runs, then one job runs `npm ci`, the type check and `npm test` (plus `forge lint` if it runs without a login) and ends green.
- AC-0.4 Given a new chat, when it reads AGENTS.md, then it finds the verified `npm test` command and the architecture: storage keys (§3), resolvers, triggers, queues, scopes and Forge variables.
Tests: T-0.1 (unit), T-0.2 (unit), T-0.3 (CI), T-0.4 (review)

### U1 — Notice real edits  (Must · demo-critical)
Covers: US-01, US-08, US-16, US-17, US-18, US-25      Screens: S-01, S-05 Docs in This Space, S-04 (top line)      Depends on: U0      Est: 3h
Replaces: "Pretend an Edit"; the draft's fixed versions 1 → 2 (`draftFor`); the `{pageTitle}` placeholder (`PAGE` in `src/resolvers/index.ts`) and the other U1 placeholders (§4 rule 8); the 250-page limit in `listDocs`.
Acceptance (Given/When/Then):
- AC-1.1 Given a ready doc, when someone publishes an edit in Confluence, then within a minute its status under the title and in Docs in This Space is "Change to Review", and See the Change's top line names the real versions, editor and time.
- AC-1.2 Given a doc with a change to review, when it is edited again before the BA decides, then the same draft now runs from the ready version to the newest one (for example "version 3 → 5"). There is still one draft (US-16).
- AC-1.3 Given a doc in Writing or in Not Requirement Specs, when it is edited, then nothing changes.
- AC-1.4 Given an edit whose event never came (for example a page over 200 kB), when Docs in This Space opens, then the app sees the newer version and treats it as in AC-1.1.
- AC-1.5 Given a space with more than 250 pages, when Docs in This Space opens, then every page is listed (the app follows Confluence's `next` cursor).
- AC-1.6 Given See the Change, when "Show the Change on the Page" is clicked, then Confluence's compare view opens on the two real versions.
- AC-1.7 Given Laras's OK to make a test page, when a ready page over 200 kB is edited, then the result (event arrived or not) is written in §5; AC-1.4 catches a missed one either way (§6 Q2).
- AC-1.8 (one space is one project, decided 21 Nov, §6 Q8) Given learned docs in two spaces, when Mise en Place opens in one of them, then Docs in This Space and everything learned (CRUD Matrix, Data Dictionary, Function List, Traceability, CRUD Check) show only that space's docs. The questions and the Change Log follow in U4 and U6.
Tests: T-1.1 (e2e, golden path), T-1.2 (e2e), T-1.3 (unit), T-1.4 (unit + e2e), T-1.5 (unit), T-1.6 (e2e), T-1.7 (e2e), T-1.8 (unit + e2e)
Note: What Changed and Functions Affected still show the example change until U5.

### U2 — Load Sample Data for real  (Must · demo-critical)
Covers: US-30, US-31 (step 1), US-32      Screens: S-05 Get Started      Depends on: U0      Est: 3h
Replaces: the pretend loading (`loadSampleData` only waits and sets `sampleLoaded`); the one-item Jira list (`jiraSpaces` in `src/frontend/space.tsx`).
Before it starts: the app also installed on the site's Jira, plus the Jira and Confluence write scopes (Laras runs `forge install --upgrade` in cmd if asked). First check that a Confluence screen can reach Jira.
Acceptance (Given/When/Then):
- AC-2.1 Given a space without the sample pages and a Jira project the judge can create tickets in, when the judge picks the project and clicks Load Sample Data, then the space gets the sample requirement pages and the project gets one ticket per page. Each page links its ticket and each ticket links its page. Nothing is learned (decision, 19 Nov).
- AC-2.2 Given some or all of the sample pages or tickets already exist, when Load Sample Data is clicked again, then nothing is duplicated: only what's missing is made (US-32).
- AC-2.3 Given the Jira project list, when it opens, then it shows the real projects the person can create tickets in.
- AC-2.4 Given Jira or Confluence refuses part-way, when it stops, then the screen says so, and clicking again finishes the rest without duplicates.
- AC-2.5 Given a space and Jira project where the sample pages and tickets already exist, when Load Sample Data runs there, then it finds them and makes nothing new.
- AC-2.6 Given the sample pages, then their words are the prepared docs Laras gives, copied as they are. The sample's pages are one list that Load Sample Data takes as input, so its unit tests use a made-up list, and swapping the sample changes nothing in the code but that list.
Tests: T-2.1 (e2e, golden path, in a test space and project made with Laras's OK), T-2.2 (unit + e2e), T-2.3 (e2e), T-2.4 (unit), T-2.5 (e2e), T-2.6 (review)
Open for this unit: who the sample tickets are assigned to (§6 Q9).

### U3 — Learn a doc with the AI  (Must · demo-critical)
Covers: US-02, US-04, US-05, US-06, US-21, US-23, US-40, US-41      Screens: S-02, S-03, S-03b, S-05 (AI budget line, CRUD Matrix, Data Dictionary, Function List, CRUD Check)      Depends on: U1      Est: 5h
Replaces: `learnedFor`, `docForTitle` and `DocKey` in `src/mock.ts`; `BA` where a doc is marked ready (AC-3.4); `buildMatrix`'s order by the mock's function list (`lifeCycle`; it moves to `src/matrix.ts`; the new order is Laras's call when U3 starts); `current()` in `src/resolvers/index.ts` (since 3.87 it counts a doc as learned only if its function name starts with `{`, so real AI results would show as not learned); the U3 placeholders (§4 rule 8); the pretend budget ($0.18 + $0.09 a doc); the switches "The AI budget is used up", "The AI fails", "The AI finds nothing in the doc" and "Some docs are thin".
Before it starts: the payment method is on the Developer Space (added 21 Nov). Check the Forge LLM docs, models and prices (check what changed since 23 Nov). Ask Laras §6 Q17 (how many tickets a function has), with a drawing.
Acceptance (Given/When/Then):
- AC-3.1 Given a doc in Writing, when the BA clicks Mark as Ready → Yes, Read It, then the AI reads that version of the page (words and tables) with this space's project memory, and What the App Learned shows every function it found. Each function has its own Table · Field · What It Does table and its ticket (one block per function, Figma version 18: https://www.figma.com/design/jXwanS62F7wfBu8HgJVxUO?node-id=36-343).
- AC-3.2 Given a learned doc that names a field, when a doc that calls the same field by another name is learned, then the AI links the two by itself (US-05), and the Data Dictionary shows the other name under Also Called (golden path today: "patient mobile" = Phone number).
- AC-3.3 Given a page that links Jira tickets, when it is learned, then each function gets one of the page's own tickets. With none: "Linked ticket: —".
- AC-3.4 Given What the App Learned, when the BA changes letters, removes a field and clicks Save, then exactly that is saved, with the version that was read, the BA's real name and the date. Cancel or closing the window saves nothing.
- AC-3.5 Given the AI finds nothing, then "No Functions Found" shows. Given the AI fails or takes too long, then "Couldn't Read This Doc" with Try Again shows, and the doc stays in Writing.
- AC-3.6 Given any AI call, when it ends, then its real cost is added to this site's spend for the month, and the line "AI used on this site this month: $x of $y" shows it. The cap y is a Forge variable per environment: $15 in development, $3 in production.
- AC-3.7 Given the spend has reached the cap, when the BA clicks Mark as Ready, then "AI Budget Used Up" shows and no AI call is made.
- AC-3.8 Given a doc that names its tables but no fields, when it is learned, then its rows are table-level, and the Data Dictionary shows "Not in the doc." (DESIGN §6b).
- AC-3.9 Given the sample docs, when the cheaper and the stronger model each read them once, then the pick and the cost per reading are written in §5 (§6 Q3).
- AC-3.10 Given every sample doc learned, when the CRUD Matrix, Data Dictionary, Function List and CRUD Check open, then they show the key points written in the sample's file (today docs/EXAMPLE-PROJECT.md): its gaps, and the field the unlinked doc calls by another name. Other cells may differ where the AI reads a doc another way.
- AC-3.11 (Shapes S2) Given two docs that each have a function with the same name, when both are learned, then both stay in the CRUD Matrix, Function List and Data Dictionary; neither replaces the other.
- AC-3.12 (Shapes S3) Given a doc that isn't laid out like the sample (for example plain prose, or a page made from Confluence's Product Requirements template), when it is learned, then the AI finds its functions and the data each one uses. Tried on a test page made with Laras's OK.
Tests: T-3.1 (e2e, golden path), T-3.2 (e2e, golden path), T-3.3 (unit), T-3.4 (e2e), T-3.5 (unit), T-3.6 (unit + e2e), T-3.7 (unit), T-3.8 (unit), T-3.9 (review), T-3.10 (e2e, golden path), T-3.11 (unit), T-3.12 (e2e)
If it doesn't fit one chat, split it here: (a) the reading, the budget and Save; (b) one block per function.

### U4 — The AI's questions at Learn  (Must · demo-critical, golden path step 4)
Covers: US-51 (the questions at Learn), US-06 (the gap questions), US-25      Screens: S-05 Questions From the AI      Depends on: U3      Est: 2h
Replaces: `questionsFor` and `gapQuestionsFor` in `src/mock.ts`; the single `answers` key; the U4 placeholders (§4 rule 8).
Acceptance (Given/When/Then):
- AC-4.1 Given a doc being learned, when the AI reads it, then the same reading also writes the questions the doc leaves open, knowing the whole project. When the BA saves, they appear in New, and "From the Doc" links the page.
- AC-4.2 Given the CRUD Check gaps after this doc, when the AI reads it, then it writes a question for each gap it thinks is worth asking, never one it asked before. Each links to the CRUD Check searched for its table.
- AC-4.3 Given questions the BA already moved (Waiting for the Client, Closed), when another doc is learned, then they keep their place and aren't asked again.
- AC-4.4 Given 1,000 questions, then each question and each answer is stored under its own key, and every section shows 20 a page.
- AC-4.5 Given questions in two spaces, when Questions From the AI opens in one, then it shows only that space's questions, gap questions included.
Tests: T-4.1 (e2e, golden path), T-4.2 (e2e), T-4.3 (unit), T-4.4 (unit), T-4.5 (unit)

### U5 — Check the change with the AI  (Must · demo-critical: the wow)
Covers: US-08, US-09, US-13 (the AI part), US-16, US-41      Screens: S-04 sections 1–2, S-01      Depends on: U1, U3      Est: 4h
Replaces: `draftFor` (the same placeholder change on every edit); "The AI fails" for edits; the U5 placeholders (§4 rule 8).
Acceptance (Given/When/Then):
- AC-5.1 Given an edit to a ready doc (U1), when the check runs, then What Changed shows the AI's headline and before → after rows from the two real versions, in the one format every edit gets. An edit that changes nothing in meaning has 0 functions affected.
- AC-5.2 Given the data the change touches, when the app looks down this space's matrix, then Functions Affected lists every learned function that uses that data (by field, by another name the AI linked, or by table for table-level rows), with its ticket and letters, including functions nobody linked. The sample's demo change finds the Functions Affected written in its file (golden path today: Phone number → Register patient, Edit patient profile, Send reminder SMS).
- AC-5.3 Given each affected function, then the AI writes what the change may mean for it and what to check, knowing the whole project. Maybe Affected holds the AI's guesses, each with how it relates.
- AC-5.4 Given the AI fails, then the status is "Couldn't Check the Edit", and Try Again runs the check again. Given the budget is used up (before or between the AI calls), then the status is "AI Budget Used Up", the edit is kept, and it is checked when Mise en Place next opens with budget left (decision, 19 Nov; §6 Q6).
- AC-5.5 Given a second edit before the BA decides, when the check runs, then it reads from the ready version to the newest one and replaces the draft (US-16).
- AC-5.6 Given the check, then the same AI answer also gives what the doc says after the change (its functions and rows), kept with the draft for U6 (US-13), with no extra AI call.
- AC-5.7 Given the golden path's change, when it is checked, then its cost is written in §5, and the whole golden path stays under $0.50 (N-3).
- AC-5.8 (Shapes S4) Given an edit that changes several fields, in one table or more, when it is checked, then each What Changed row names its field, and Functions Affected covers every changed field.
- AC-5.9 (Shapes S5) Given an affected function that does several things with the changed field (for example reads and updates it), then its row keeps all its letters. The row is drawn for Laras first and built after her yes.
Tests: T-5.1 (e2e, golden path), T-5.2 (unit + e2e, golden path), T-5.3 (e2e, golden path), T-5.4 (unit), T-5.5 (unit + e2e), T-5.6 (unit), T-5.7 (review), T-5.8 (unit), T-5.9 (unit + review)
How it works: two AI calls per change. (1) The two versions → what changed and what the doc now says. (2) The app's matrix lookup gives the sure functions → the AI writes a line and a check for each, plus Maybe Affected. (§1 rule 3: the sure list comes from the lookup.)

### U6 — Post to Jira, and the matrix follows the doc  (Must · demo-critical)
Covers: US-10, US-11, US-12, US-13, US-14, US-15, US-19, US-20, US-23 (owner), US-24 (people), US-25      Screens: S-04 sections 2–4 and after the decision, S-06, S-05 Change Log and Traceability      Depends on: U5      Est: 4h
Replaces: the made-up people (`ticketPeople`, the draft's people and reviewer in `src/mock.ts`); the comment preview's placeholders (`shown` in `src/frontend/review.tsx`), so the preview is the real post again; the other U6 placeholders (§4 rule 8); the pretend posting; "Posting fails on one ticket"; the single `changeLog` key.
Acceptance (Given/When/Then):
- AC-6.1 Given a draft, when See the Change opens, then Who Is Informed lists the real people on the told tickets: whoever is or was assigned (Jira's history) and the watchers. Assignees are ticked, watchers aren't.
- AC-6.2 Given many people (for example 40 people on 15 tickets), when Who Is Informed shows them, then it stays easy to read. The layout is drawn for Laras first and built after her yes.
- AC-6.3 Given the BA clicks Post to N Jira Tickets, then each told ticket gets one comment, the same as the preview (`buildComment`), posted as the BA, with the Why and a real @mention for each ticked person on that ticket, so Jira tells them its own way. No other code writes to Jira, except Load Sample Data's tickets (N-6).
- AC-6.4 Given a ticket fails, then "Posted on X of N" shows, and Try Again posts only the failed ones. No ticket gets the comment twice.
- AC-6.5 Given Post (all done) or Tell Nobody, then the Change Log gets one row, the doc's learned functions become what the doc says now (AC-5.6), the ready version moves to the edited version, and the status is "Ready, Watching for Changes" again.
- AC-6.6 Given a change that changes letters (Figma version 13: https://www.figma.com/design/jXwanS62F7wfBu8HgJVxUO?node-id=32-373), when it is decided, then the CRUD Matrix and the CRUD Check show the new letters at once.
- AC-6.7 Given Decide Later, then nothing is posted or learned, and the draft waits in Docs in This Space.
- AC-6.8 Given Traceability and the Function List, then People on the Ticket and Owner are real people. Each Change Log row is stored under its own key with its space (works with 1,000 rows), and the Change Log shows only this space's rows.
- AC-6.9 Given the BA removed a function and added a Maybe Affected, when posting, then exactly the tickets left in the list get the comment, and each comment's "Also affected" matches them.
Tests: T-6.1 (e2e), T-6.2 (review + e2e), T-6.3 (e2e, golden path: open the unlinked function's ticket in Jira), T-6.4 (unit), T-6.5 (unit + e2e, golden path), T-6.6 (unit), T-6.7 (e2e), T-6.8 (unit + e2e), T-6.9 (unit), T-6.10 (unit)

### U7 — Ready for a judge: nothing pretend  (Must · demo-critical)
Covers: US-17, US-18, US-31, and a last check of every screen      Screens: S-05 Get Started, all      Depends on: U2, U3, U4, U5, U6, U9      Est: 3h
Replaces: Prototype Controls (the menu item and `setFlags`, `pretendEdit`, `resetPage`); what is left of `src/mock.ts`; the `flags` key.
Acceptance (Given/When/Then):
- AC-7.1 Given a space where nothing is learned, when Mise en Place opens, then Get Started opens, every tick comes from real data, and each step's one button leads to the next thing to do.
- AC-7.2 Given the golden path (§1, steps 1–9) on the developer site, when it runs end to end, then nothing is pretend: every text on every screen comes from the docs (by the AI, tagged), is worked out by the app, comes from Confluence or Jira, or is a label Laras approved (checked against internal/TEXT-SOURCES.md).
- AC-7.3 Given the menu, then Prototype Controls are gone. "Reset Everything" stays only in the development environment, for tests and the demo video (§6 Q13). A search of `src/` finds no `{placeholder}` left on a screen (rule 27, §4 rule 8).
- AC-7.4 Given 100 learned docs (a unit test with mocked storage), when the app page opens, then it answers in under 5 s (it reads the records in batches, not one call per page).
Tests: T-7.1 (e2e, golden path), T-7.2 (e2e, golden path, the full run), T-7.3 (review + e2e), T-7.4 (unit)
Checkpoint: when U7 is accepted, the golden path works end to end (workflow P6 step 5).

### U8 — Ask It First: the Rovo agent  (Should · Best Agents bonus)
Covers: US-50      Screens: S-07      Depends on: U6      Est: 3h
Before it starts: check that the agent's actions can read the app's storage (the app is installed on Confluence and Jira).
Acceptance (Given/When/Then):
- AC-8.1 Given Rovo chat on the developer site, when someone asks the Mise en Place agent whether a change touches their function (golden path today: "Does the phone-number change touch my function?"), then it answers from the matrix and the change log, with links to the pages and tickets.
- AC-8.2 Given a question the matrix can't answer, then the agent says it doesn't know and names who marked the doc ready.
- AC-8.3 Given the agent's actions, then they only read: none changes a doc, the matrix or a ticket.
- AC-8.4 Given a site without Rovo, then the rest of the app works the same.
Tests: T-8.1 (e2e), T-8.2 (e2e), T-8.3 (unit), T-8.4 (review)

### U9 — Questions follow the docs and the changes  (Must · built after U6, before U7)
Covers: US-51 (the rest)      Screens: S-05 Questions From the AI, S-06      Depends on: U4, U6      Est: 3h
Acceptance (Given/When/Then):
- AC-9.1 Given a decided change, when the AI checks it, then it also checks the open questions: a question the change answers, or a gap it fills, is shown as such (drawn for Laras first), and new questions the change raises go to New.
- AC-9.2 Given a question in Waiting for the Client, then "waiting for the client" shows on the affected tickets, the way Laras picks when this unit starts (§6 Q12).
- AC-9.3 (added 3 Dec) Given open questions in this space (New or Waiting for the Client), when the AI learns another doc, then the same reading also checks them: a question the doc answers, or a gap it fills, moves to Closed and says which doc answered it, shown the same way as AC-9.1. Nothing is deleted (the 21 Nov rule: nothing disappears), and the BA can move it back. No extra AI call.
Tests: T-9.1 (e2e), T-9.2 (e2e), T-9.3 (unit + e2e)

### U10 — The Old Thing: places that still say it  (Should · cut 2 Dec, back 4 Dec)
Covers: US-52      Screens: S-04 (a new part, drawn first)      Depends on: U5      Est: 3h
Acceptance (Given/When/Then):
- AC-10.1 Given a change, when it is checked, then the draft also lists the places in the other ready docs that still say the old thing, each with a link and a suggested fix. The AI reads only the docs of the affected functions, to keep the cost low. *(4 Dec: and only their lines that name the changed data, up to 40,000 characters per check; decisions log 2026-12-04.)*
- AC-10.2 Given the golden path's change, when it is checked, then the extra cost is written in §5.
Tests: T-10.1 (e2e), T-10.2 (review)
Not now (proposal, §6 Q15): edits to those pages joining the same draft.

### U11 — Apply a simple fix  (Could · cut 2 Dec: Won't)
Covers: US-53      Screens: S-04      Depends on: U10      Est: 2h
Acceptance (Given/When/Then):
- AC-11.1 Given a suggested fix that is a table value or one sentence, when the BA clicks Apply, then the app writes it into the page as a new version (undone from the page history), and doesn't count its own edit as a new change.
Tests: T-11.1 (e2e), T-11.2 (unit)

### U12 — Fix a misread cell  (Could · cut 2 Dec: Won't)
Covers: US-54      Screens: S-05 CRUD Matrix      Depends on: U7      Est: 2h
Acceptance (Given/When/Then):
- AC-12.1 Given the CRUD Matrix, when someone fixes a misread cell, then the fix is saved with who and when, nobody is told, and the fix is kept when the doc is read again.
Tests: T-12.1 (e2e), T-12.2 (unit)

### U13 — The app page opens on the change  (Must · demo-critical, added 6 Dec)
Covers: US-17, US-19, the product rule "What a judge understands first" (AGENTS.md, §5 2026-12-05)      Screens: S-05 (the app page), S-04 section 2      Depends on: U5, U6, U7      Est: 3h
Design: Figma version 25, https://www.figma.com/design/jXwanS62F7wfBu8HgJVxUO?node-id=75-2 (25a, 25b, 25c). No new feature: existing data and screens, a new order and new words (listed in the frame's note; Laras sees every built label before deploy).
Acceptance (Given/When/Then):
- AC-13.1 Given a space with at least one ready doc, when the app page opens, then it shows "Changes to Review ({changeCount})": one row per doc waiting for review (Change to Review, held, failed or still checking), with the doc (link), its versions and date, the AI's headline (Written by the AI), "{functionCount} functions" and "in {otherDocCount} other docs", and See the Change, which opens the existing window. A check still running shows "Checking the Edit…"; a failed or held one shows what Docs in This Space shows today. While no doc is ready, the page still opens on Get Started.
- AC-13.2 Given no change waiting, then the page shows "Changes to Review (0)", the line "No change is waiting. When someone edits a ready doc, the app checks the edit and lists it here." and the button Open Docs in This Space.
- AC-13.3 Given the side menu, then it has four groups in this order: Changes (Changes to Review, Change Log), Docs (Docs in This Space, Questions From the AI), How It Knows (CRUD Matrix, Data Dictionary, Function List, Traceability, CRUD Check), Try It (Get Started). Nothing is removed.
- AC-13.4 Given the app page, then its top line is the pitch: "When one requirement doc changes, Mise en Place finds the other functions that use the same data, even in docs nobody linked, and tells their people on Jira. Nobody is told until you post it."
- AC-13.5 Given See the Change, when an affected or maybe-affected function belongs to another doc than the edited one, then its row has the tag "From Another Doc" and the line "In {otherDocTitle}" with a link to that doc.
- AC-13.6 Given the counts, then they are built for real data: 0, 1 and many waiting changes; "{otherDocCount}" counts distinct other docs; the list pages at 20 like the other tables.
Tests: T-13.1 (e2e), T-13.2 (e2e), T-13.3 (e2e), T-13.4 (e2e), T-13.5 (unit + e2e), T-13.6 (unit)

### U14 — AI Usage: what the AI did and what it cost  (Should · added 8 Dec)
Covers: "Be open about the AI" (§5 2026-11-19), N-3 (AI cost), US-25 (one space is one project)      Screens: S-05 (the app page: top line and a new menu item)      Depends on: U3, U5, U13      Est: 4h
Why: the app page shows only the month's total ("AI used on this site this month: $x of $y"); nobody can see what made it up (Laras, 8 Dec). Words below are proposals; Laras sees every label before deploy.
Acceptance (Given/When/Then):
- AC-14.1 Given the top line, then it has a link "See What the AI Did" that opens a new menu item **AI Usage** under Changes.
- AC-14.2 Given AI Usage, then it lists one row per AI job in this space, newest first: When ({date} {time}), What the AI Did (Read the Doc · Checked the Edit · Wrote Gap Questions), Doc ({docTitle} as a link, or "CRUD Check"), Model ({modelName}), Cost (${cost}). A change check is one row with the cost of both calls. A job that failed after being paid for still gets its row, marked as failed.
- AC-14.3 Given another space on the site, then its rows never show here (US-25); one line under the table: "This space this month: ${spaceTotal}. Other spaces on this site: ${otherTotal}." so the numbers add up to the top line.
- AC-14.4 Given real data: 0 rows (an empty-state line), 1, and thousands (one key per row, 20 a page like the other tables).
- AC-14.5 Given a job, then saving its row adds no AI call and never stops the job if the save fails.
Tests: T-14.1 (unit: one row per job, both calls summed, failed job kept), T-14.2 (unit: only this space; the two totals add up), T-14.3 (e2e: the link, the list, the empty state)

### Every Must story has a unit

| Story | Unit | Story | Unit | Story | Unit |
| --- | --- | --- | --- | --- | --- |
| US-01 | U1 | US-12 | U6 | US-21 | U3 |
| US-02 | U3 | US-13 | U5, U6 | US-23 | U3, U6 |
| US-04 | U3 | US-14 | U6 | US-24 | U6 |
| US-05 | U3 | US-15 | U6 | US-30 | U2 |
| US-06 | U3, U4 | US-16 | U1, U5 | US-31 | U2, U7 |
| US-08 | U1, U5 | US-17 | U1, U7 | US-32 | U2 |
| US-09 | U5 | US-18 | U1, U7 | US-40 | U3 |
| US-10 | U6 | US-19 | U6 | US-41 | U3, U5 |
| US-11 | U6 | US-20 | U6 | US-51 | U4, U9 |
| US-25 | U1, U4, U6 | | | | |

Should: US-50 → U8; US-52 → U10 (cut 2 Dec, back 4 Dec). Could: US-53 → U11, US-54 → U12 (both cut 2 Dec). Removed: US-03, US-07, US-22.

### For P7 (don't forget)
- **The setup instructions (README) say: "Use one Confluence space per project."** Some teams keep several projects in one space, and Mise en Place keeps one matrix per space (US-25; DESIGN §5, round 10). Checked by T-P7.7.
- **Before P7a, the big sample set** (Laras's reminder, chat 08; Tue 15 Dec): many requirement docs that read like a real team's work, plus some meeting notes, on the developer site. It tests N-8 and gives the demo a real size. Ask Laras before creating anything. Learning N docs costs about N × the cost per reading (from U3).

## 5. Decisions log

| Date | Decision | Why |
| --- | --- | --- |
| 2026-11-19 | Idea final; decisions before this date are in the brief's §12 (internal) | Idea firming done in chats 01–07 |
| 2026-11-19 | Golden path as in §1, open to change later | Laras accepted the draft |
| 2026-11-19 | Load Sample Data creates the three pages and tickets only; nothing is learned in advance; the judge clicks Ready on each | "If you already prepared Learn, it won't show what our app does." Showing the learning proves the matrix isn't hand-made |
| 2026-11-19 | Be open about the AI: the app says when it is reading with AI and that it takes a few seconds | Laras: "we can be clear about it". *Time part dropped 20 Nov (US-03 removed); the purple AI tags stay* |
| 2026-11-19 | The Rovo agent comes after the golden path, not inside it | The core must work on sites without Rovo |
| 2026-11-19 | Name: **Mise en Place**. GitHub repo `ervhint/mise-en-place` (private); Developer Space `mise-en-place` | "Everything in its place": somebody who keeps the project in place, remembers which function uses which data, and knows what a change touches. Checked: no Devpost project (58 results), no Marketplace app with this name. "Understudy" was dropped: another Codegeist 2026 entry already uses it |
| 2026-11-19 | G1 passed | Laras read the plan and said G1 is good to go |
| 2026-11-19 | People who can't edit a doc see its state under the title, but can't open Ready or Review (answers open question 6) | Matches rule 7: the doc's editors decide. Laras accepted the proposal. *Dropped 20 Nov with US-22 ("too much for us now")* |
| 2026-11-19 | The app page shows "AI used on this site: $x of $y" | A judge can see the cap working. Laras accepted the proposal |
| 2026-11-19 | An edit made while the AI budget is used up is kept and checked when the budget is back | No change gets lost. Laras accepted the proposal |
| 2026-11-19 | Load Sample Data puts the pages in the space where the app page was opened; the judge picks the Jira space for the tickets (answers open question 8) | Works on any site without guessing. Laras accepted the proposal |
| 2026-11-19 | Page flow stays as Mermaid in docs/DESIGN.md; no FigJam board | One copy, no drift. Figma saved for later screens |
| 2026-11-19 | G2 passed | Laras: "G2 is passed" |
| 2026-11-19 | The example project (sample data, demo, video) is a **clinic booking system**: Patient and Appointment; Register patient, Book appointment, Send reminder SMS, Cancel appointment; the change "phone number becomes required" finds Send reminder SMS. Replaces the online-shop example; golden path §1 rewritten the same day | Laras: "i'd rather we are building the clinic booking system". Familiar to any judge, small, and the reminder SMS gives the unlinked-function moment |
| 2026-11-19 | The clinic example in docs/EXAMPLE-PROJECT.md accepted as written (5 functions, 2 tables, reason "Found in Testing") | Laras: "Looks good" |
| 2026-11-19 | G3 passed: the Review window follows Sample 07 "Research Mix" (what changed → functions affected → why, optional → who is informed → Jira comment preview → decision) | Laras's order, backed by the research in docs/DESIGN.md §5. Laras: "i think sample 07 right?", then `continue` |
| 2026-11-19 to 20 | G4 feedback 1–8: the app page tabs, the CRUD Check table, honest thin docs, one search box, the "Mark as Ready" strip | Recorded in docs/DESIGN.md §6b and §7 (not copied here) |
| 2026-11-20 | The app works on Confluence **pages** only; live docs come later | A page's "Update" click is one clear moment to compare two versions. Atlassian recommends pages for specs that need approval, and its approvals work only on pages. A live doc sends a snapshot event after each editing session, and one developer reported a Forge app not receiving those events. Laras: "if it's official from the atlassian, then leave it" |
| 2026-11-20 | The Confluence page only shows the status; marking ready and reviewing happen in Mise en Place, which has its own menu (Docs · What the App Has Learned · Try It) | Laras (chat 05); Figma version 4 |
| 2026-11-20 | One output format for every change; no special screen for a wording fix | Laras: "how do you know that it's only a wording fix?" |
| 2026-11-20 | Stories US-03, US-07 and US-22 removed; no fixed counts in stories; every built page has a story (US-17, 18, 19, 23, 24) | Laras, chat 07 story check |
| 2026-11-21 | Get Started walkthrough; Docs in This Space with Not Requirement Specs; CRUD Matrix tables 10 at a time; status "Change to Review" | Figma versions 14, 17, 20, 16; Laras: "all version is ok" |
| 2026-11-21 | Questions From the AI is its own page: New · Waiting for the Client · Closed, nothing disappears, the client's answer in a window; every CRUD Check gap is a question | Research round 9 (DESIGN.md §5); Figma version 22; Laras, chat 08 |
| 2026-11-21 | The AI is a clone of the BA inside the project; nothing the user reads is a fixed sentence built by the backend (rule 3) | Laras, chat 08 (internal/mise-en-place.md) |
| 2026-11-21 | G4 passed: every screen reviewed by Laras (prototype 3.84.0, commit e8d3b3b); P5 started | Laras: "we are in P5 right? do it" |
| 2026-11-21 | One space is one project: everything in Mise en Place belongs to its space (the prototype mixed every space on the site) | Laras: "it's for one project, if you have another project, everything would be different" |
| 2026-11-21 | Payment method added to the Developer Space | Laras; needed before U3, the first Forge LLM call |
| 2026-11-21 | AI cap per site: $15 a month on the build site, $3 a month on each judge's site | Laras: "let's make some room for judge, just make it $3" |
| 2026-11-21 | "One space is one project" is a story (US-25) and a rule in AGENTS.md | Laras: "im affraid we will forget since i always change chat before do the unit" |
| 2026-11-21 | The setup instructions say "Use one Confluence space per project"; a project as one part of a shared space is a Won't for now | Research round 10 (DESIGN §5): common and suggested by Atlassian, but some teams keep several projects in one space. Laras: "do it, so we wont forget" |
| 2026-11-21 | US-51 (the AI's questions) is a Must: U4 and U9 are in the core | Laras: "it's what we're going to build, it's the heart of everything" |
| 2026-11-21 | The app is installed on the developer site's Jira too (development) | Needed before U2; Laras asked Claude to do it |
| 2026-11-21 | G5 passed: the build plan (§2–§6) and the test plan (docs/TESTS.md) approved; P6 starts with U0 | Laras: "G5 passed" |
| 2026-11-21 | Tests never use the prepared sample docs (the clinic pages, tickets, names): each test makes up its own small example. AC-0.2 changed to match | Laras: "im going to use another prepared docs"; tests tied to the sample would fail when it changes |
| 2026-11-21 | The test plan and the acceptance criteria name no sample: browser tests take their expected answers from the sample's file (today docs/EXAMPLE-PROJECT.md); any sample needs a field with another name in an unlinked doc, a gap, and a demo change that touches the unlinked function | Laras: "yes please" to Claude's check of what was still tied to the clinic sample |
| 2026-11-22 | Shapes for any project (§3, S1–S6): several functions per doc, a function known by its page and its name, any doc layout, several fields per change (each What Changed row names its field), all letters kept; how many tickets a function has is §6 Q17. New AC-3.11, AC-3.12, AC-5.8, AC-5.9; AC-3.10 checks only the key points in the sample's file. The 19 Nov idea and logic files are marked as history (the plan wins) | Laras: "Yes, make them", after Claude found the docs still shaped by the sample (one function per doc, one ticket per function, one field per change). No built page changes; the two spots that may look different (S5, Q17) are drawn first |
| 2026-12-02 | Back to P4 for rule 27 (workflow V17): every value on every screen is a `{placeholder}`, real site values included; prototype 3.87.0 (commit 674b041). G4 passed again | Laras: "i think everything is already ok" |
| 2026-12-02 | P5 check against 3.87.0: each unit puts back the real values for the placeholders it owns (§4 rule 8); new calendar from Thu 3 Dec, golden path by Sun 13 Dec; U10, U11 and U12 cut to Won't | U1 was due 23 Nov, and no days were left for them. Laras: "Yes, apply all" |
| 2026-12-02 | G5 passed again: the build plan and the test plan match the prototype 3.87.0; P6 goes on with U1 | Laras: "i have approve all of them" |
| 2026-12-02 | T-3.9 (AC-3.9): Haiku 5.5, Sonnet 5.5 and Opus 5.5 each read the 5 sample docs once. Cost per reading: Haiku $0.0015, Sonnet $0.006, Opus $0.014. All three linked "patient mobile" to Phone number and kept the tickets right. Opus was the most complete (Book appointment creates and reads Date and time; Cancel appointment reads Date and time) and copied the doc's words exactly ("patient mobile"); Sonnet missed one or two reads; Haiku missed more. Golden path (5 readings + 1 check) costs well under N-3's $0.50 on any of them. Laras picked Opus 5.5 for learning (§6 Q3): readings happen once per doc, so quality matters more than the extra cent | Run on the developer site through a temporary web trigger, removed after; Laras: "opus is too pricey but fit my needed", Claude recommended Opus 
| 2026-12-02 | T-5.7 (AC-5.7, N-3): a change check (two AI calls, Opus 5.5) costs about $0.05 (3 checks on Register patient: $0.14). Golden path: 5 readings × $0.014 + 1 check ≈ $0.12, under $0.50 | Measured on the developer site with the sample's demo change (7.14.0–7.16.0) |
| 2026-12-03 | U9 also checks the open questions when a new doc is learned (AC-9.3): a question the doc answers moves to Closed and names the doc; nothing deleted, no extra AI call. U9 is 3h now (still Sat 12 Dec) and built on Opus 5.5 · medium, since it changes the AI's prompts (workflow V18 §9: Opus for judgment; U3 and U5 were Opus) | Laras, testing U4 on her own Stock Management space: questions pile up and "some of them might be answered" by later docs; "i think yes, and the model to do it should change as well" |
| 2026-12-04 | U10 (The Old Thing, US-52) is back, built after U8: See the Change also lists the places in the other ready docs that still say the old thing, each with a link and a suggested fix; the AI reads only the docs of the affected functions. U11 and U12 stay cut; §6 Q15 (edits to those pages joining the same draft) stays Not now | U0–U9 were done and pushed by 3 Dec, about 10 days ahead of the calendar. Laras: "I think we should bring back U10" |
| 2026-12-04 | The AI reads only the lines of the other docs that name the changed data (logic §7 step 2), not whole pages: each paragraph, list line or table row that names the field by any of its names (its own name, the other names the docs use), under its heading. All the affected docs are read, the ones with the most affected functions first, then A to Z, up to 40,000 characters of lines per check (about $0.05); past that the section says "The AI read {readCount} of the {docCount} ready docs of the functions affected." Known limit: a sentence that means the field without naming it ("it") is missed; the whole paragraph or row around a name is sent | Laras was afraid a cap of 10 docs would miss docs, and that whole pages would cost too much: "im affraid it could be more than 10 / but, if it's too big, it will hurt the cost"; then "ok" to lines only |
| 2026-12-04 | T-10.2 (AC-10.2), measured on the developer site (Opus 5.5, a temporary log of each call's tokens, removed after): the old-thing places add no AI call. Whole pages (8.3.0): the second call took 2,049 tokens in with no other doc and about 3,100–3,200 with Low Stock Alert (a 3,165-character page): about 1,100 tokens more. Lines only (8.6.0): the same doc sends 3 lines, 536 characters; the second call took 2,179–2,193 tokens in: about 140 tokens more, $0.0006. With the places the AI writes out (about 150 tokens for 2 places, $0.003), **the extra cost per check is about $0.004 per other doc that names the field**, and at most about $0.05 + the places past the 40,000-character limit. Your Edit 1 + Edit 2 still finds both places in Low Stock Alert. A whole check on Item Master costs about $0.10 (it is a big doc); the golden path stays well under N-3's $0.50 | Measured 4 Dec, 8.3.0 and 8.6.0, `forge logs` |
| 2026-12-05 | **What a judge understands first, and we stick with it:** Mise en Place follows a change through the data into docs nobody linked; the others only compare a doc with the tickets someone already linked to it. Pitch: "When one requirement doc changes, Mise en Place finds the other functions that use the same data, even in docs nobody linked, and tells their people on Jira." The app page, README, Devpost text and demo video lead with this moment; the matrix, dictionary and the rest come after it as "how it knows." No new features (Laras, same day); the remaining days go to making this clear | Code of 7 public Codegeist 2026 drift entries read 5 Dec: Driftwise (one epic ↔ its linked spec, on demand), SYNTRA (word match of requirement lines against linked tickets), TraceGate (hand-made link graph; its edit trigger acts on one demo page), TraceGuard (car-safety Jira link rules), DriftGuard AI (5 fixed payment keyword rules), Accord (AI judges a rewritten decision), Decision Tripwire (outside metrics). None follows the data into other docs or tells the people on their tickets. Laras: "i want the judge understand about this first … we need to stick with this" |
| 2026-12-06 | The lookup also counts the same field (or its other name) in a **related table**: a table that another function uses together with the changed table. A whole-table change still finds only its own table. Fixed in code, not in the AI's prompt (8.9.0) | PRD test, 5 Dec (space FOOD): PRDs make one table per context (Order, Saved place), so the other PRDs came only as Maybe. With the fix: 3 sure (was 1), section 3 finds the old wording in Saved Places. Laras: "dont tell me with adding prompt"; "Same field in any table" was not taken: it would over-match common fields like status |
| 2026-12-06 | New unit U13 (Must): the app page opens on Changes to Review, the menu gets four groups (Changes, Docs, How It Knows, Try It), the top line is the pitch, and See the Change tags a function from another doc. As drawn in Figma version 25 | Laras: "add new unit first"; the product rule of 5 Dec says the judge sees the change moment first. Screens only, built on Sonnet 5.5 · medium |
| 2026-12-08 | A change check costs more the further the change spreads: on Offline Shop (8 docs, a change touching 8 functions in several docs) one check (two AI calls, Opus 5.5) cost about $0.13–$0.14, against about $0.05 on the sample (T-5.7). The second call reads the other docs' lines that name the changed data (up to LINES_MAX) and writes one line and check per affected function | Measured on the developer site, Receive full bottles (budget line $4.94 → $5.08) |

## 6. Open questions

*21 Nov 2026 (P5). Each one is asked when the unit that needs it starts, one at a time, with a picture when it changes a screen. §1's list stays as history.*

| # | Question | Claude's proposal | When |
| --- | --- | --- | --- |
| 1 | The tagline and the differentiator line (§1 Q1) | Done 9 Dec: see §1 Q1 | before the submission (P7b) |
| 2 | Does the edit event arrive for a big page? (§1 Q2) | Test it once; the version check in Docs in This Space catches a missed edit anyway | U1 (AC-1.7) |
| 3 | The cheaper model or the stronger one? (§1 Q3) | Both read the sample docs once; pick on quality first, then cost | U3 (AC-3.9) |
| 4 | ~~The cap on each judge's site (§1 Q4)~~ | **Decided 21 Nov: $3 a month** on each judge's site (Laras: "let's make some room for judge"), $15 a month on the build site. It shows in the app page's top line, "AI used on this site this month: $x of $3.00" | U3 (AC-3.6) |
| 5 | The exact words on every new part of a screen (§1 Q5) | Shown to Laras before each deploy | every unit |
| 6 | The budget runs out in the middle of a change (§1 Q7) | The same as an edit made while the budget is used up: "AI Budget Used Up", the edit is kept and checked later, and nothing half-made is shown | U5 (AC-5.4) |
| 7 | ~~A payment method on the Developer Space (§1 Q9)~~ | **Done 21 Nov** (Laras added it) | — |
| 8 | ~~One matrix per Confluence space, or one for the whole site?~~ | **Decided 21 Nov: one space is one project** (Laras). Everything belongs to its space: the docs, everything learned, the questions, the Change Log, Get Started and the sample data. The AI learns and finds only inside the space. The AI budget stays per site, because it's the bill (Q4). Story: US-25 | U1 (AC-1.8), U4 (AC-4.5), U6 (AC-6.8) |
| 9 | Who the sample tickets are assigned to | The person who clicks Load Sample Data, so a judge gets the @mention and sees Jira's notification | U2 |
| 10 | Live docs (the app works on pages only, decision 20 Nov) | Docs in This Space leaves them out. The words under a live doc's title go to Laras first | U1 |
| 11 | Who Is Informed with many people | Drawn in Figma first | U6 (AC-6.2) |
| 12 | Where "waiting for the client" shows on a ticket (G2 question 4) | **Decided 3 Dec** (Laras: "Yes, build it"): one line in the comment the BA posts, "Waiting for the client: {question}", for each waiting question from that ticket's doc, after What to check; up to 10, then "…and N more waiting for the client". Nothing reaches Jira without the BA's click | U9 |
| 13 | How to reset for tests and the demo video once Prototype Controls are gone | Keep "Reset Everything" only in the development environment; judges never see it | U7 |
| 14 | Test the install link on a second site early, right after U7, instead of in P7 | Yes, once, on Tue 15 Dec, the day before P7a: it checks that Forge LLM and an install on both Confluence and Jira work for a judge | U7 |
| 15 | Edits to the old-thing pages joining the same draft (logic §7, step 4) | Not now (still, 4 Dec) | U10 |
| 16 | Rovo chat is for the whole site: how does the agent know which space (project) a question is about? | It answers from the space whose docs match the question, names that space, and asks when two spaces match | U8 |
| 17 | How many Jira tickets a function has (Shapes S6). Today: one per function, and its key is the function's ID (Function List, See the Change). A function with none already shows "Linked ticket: —" and "No Jira Ticket", but See the Change can't tell anyone for it | A function keeps every ticket its page links for it, and Post tells all of them. The Function List, Traceability, "Linked ticket" and See the Change show them all. Drawn for Laras first | U3 (the data), U6 (posting) |
