# PLAN: Mise en Place

Codegeist 2026 entry. Name: **Mise en Place** (French kitchen phrase, "everything in its place"). Tagline and differentiator line: before submission.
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

### Golden path (agreed 2026-11-19; updated 21 Nov, chat 08, to match the prototype 3.84.0; example in docs/EXAMPLE-PROJECT.md)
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
| **Must** (the core, end to end first) | 1 Learn (with the CRUD check), 2 Find, 3 Review, 4 Tell, the matrix page (read-only), Load Sample Data (pages and tickets only, nothing learned), the per-site AI cap |
| **Should** (after the core, one at a time) | 5 Ask it first (Rovo agent), 6 Anything missing, 7 The old thing (layer 1) |
| **Could** (only if time) | 8 Apply (layer 2), 9 Fix the matrix on its page |
| **Won't** (the video's "what's next") | Bigger drafts (test cases, sections, ER diagrams); Word or Excel docs on the ticket; finding testers from a Tester field or test tickets; Confluence live docs (pages only for now, §5) |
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
1. The tagline and the differentiator line (before submission). The name is settled: Mise en Place (§5).
2. Test early: does the page-updated event arrive for a big page? (A vendor reports events over 200 kB are dropped.)
3. Model test: the cheaper model against the stronger one on learning the sample docs.
4. The cap numbers for the build site and for each judge's site.
5. The exact words and screens: the item under the title, the review window, the post button.
6. ~~Who sees what under the title~~ Decided 2026-11-19, then dropped 20 Nov with US-22: everyone sees the status; anyone who can open Mise en Place can act.
7. What the app shows when a site's AI budget runs out in the middle of a change.
8. ~~Where Load Sample Data creates things~~ Decided 2026-11-19: pages in the space where the app page was opened; tickets in a Jira space the judge picks (§5).
9. Before P6: a Developer Space with a payment method on the Atlassian developer account (Forge LLM has no free allowance).

## 2. Non-functional
*(P5)*

## 3. Data entities
*(P5)*

## 4. Build phases and units
*(P5)*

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

## 6. Open questions
See §1, Open questions.
