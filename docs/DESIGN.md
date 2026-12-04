# DESIGN: Mise en Place

P2 draft, 19 Nov 2026. Waiting for Laras's review at G2.
Tool: **Mermaid in this file** (the workflow's fallback). Figma isn't signed in for this session, so there is no FigJam board yet.
No visual design before G2: this file says *what* each screen does, not how it looks.

Marks used below:
- **★** = on the golden path (docs/PLAN.md §1).
- *(proposal)* = Claude's idea, not decided by Laras yet.

---

## 1. User stories

### The BA (whoever writes the requirements: a BA, a product owner or a PM)

| ID | Story | MoSCoW |
| --- | --- | --- |
| US-01 ★ | As a BA, I want to see my doc's state under the page title (for example "Writing" or "Ready, Watching for Changes"), so that I know what the app is doing without opening anything. *(Changed 20 Nov, chat 07: no fixed numbers.)* | Must |
| US-02 ★ | As a BA, I want to mark a published doc as ready with one click and a confirm, so that the app learns it only when I say it's done. | Must |
| US-03 | ~~As a BA, I want the app to tell me it is reading the doc with AI and about how long it takes, so that I know why I'm waiting.~~ *(Removed 20 Nov, chat 07: Laras. The reading step still says "Reading … with AI".)* | Removed |
| US-04 ★ | As a BA, I want to see what the AI learned from my doc (its functions, and the fields each one creates, reads, updates or deletes), and change what it does with a field or remove the field before I save, so that the matrix only holds what I checked. *(Changed 20 Nov, chat 07: matches the app; rules and "where each is written" were removed.)* *(22 Nov, U0: "its functions": a doc can have several, Figma version 18; PLAN §3 Shapes S1.)* | Must |
| US-05 ★ | As a BA, I want the AI to link two names for the same data by itself ("patient mobile" = Phone number) and show it in the Data Dictionary's "Also Called", so that a function using another name isn't missed later. *(Changed 20 Nov, chat 06: no question box; a wrong link is removed in See the Change.)* | Must |
| US-06 ★ | As a BA, I want a page that shows the gaps in my docs (for each table, what no function creates, reads, updates or deletes yet), so that I know whether I'm missing something. *(Changed 20 Nov, chat 07: one page for all the gaps, the CRUD Check page; Laras: the Learn window was too crowded.)* *(21 Nov, chat 08: the AI's questions moved to their own page, Questions From the AI (US-51); the CRUD Check page is the CRUD table only. 3.82: each gap is also a question there, linked back to the CRUD Check.)* | Must |
| US-07 | ~~As a BA, I want to pick a Jira ticket when my doc has none linked, so that the app knows where to post later.~~ *(Removed 20 Nov, chat 07: Laras, for now. She'd rather the ticket link live in Confluence itself.)* | Removed |
| US-08 ★ | As a BA, I want a draft change summary to appear by itself when someone publishes an edit to a ready doc, so that I don't have to work out what it touches. | Must |
| US-09 ★ | As a BA, I want the draft to show before → after and every affected function, with one line each, including functions nobody linked, so that nobody gets missed. | Must |
| US-10 | As a BA, I want to remove a function that isn't really affected, or add one of the AI's guesses ("Maybe Affected"), so that only the right tickets are told. *(Changed 20 Nov, chat 07: matches See the Change; fixing the AI's words isn't built.)* | Must |
| US-11 ★ | As a BA, I want to write who asked for the change and why in one line, so that the team knows where it came from. | Must |
| US-12 | As a BA, I want to see who will be told and add or remove people, so that the right people hear about it. | Must |
| US-13 | As a BA, I want the matrix to take in a change when I decide on it, so that the next change is checked against what the docs say now. *(Changed 20 Nov, chat 07: a backend rule, no screen; the "What the Matrix Will Learn" section was removed. Figma version 13.)* | Must |
| US-14 ★ | As a BA, I want to post the summary on every affected ticket with one click, so that everyone hears about it in one place. *(Changed 20 Nov, chat 07: no fixed numbers.)* | Must |
| US-15 | As a BA, I want "Decide Later" (keep the draft) and "Tell Nobody" (close it), so that typos and changes still waiting for the client don't reach the team. *(Changed 20 Nov, chat 07: the app's button names.)* | Must |
| US-16 | As a BA, I want a second publish before I post to update the same draft, so that one change stays one summary. | Must |
| US-17 | As a BA, I want one list of the docs in my space with their status and what I can do next, so that I can find the docs that need me. *(Added 21 Nov, chat 07: Docs in This Space was built without a story.)* | Must |
| US-18 | As a BA, I want to move a page that isn't a requirement spec (meeting notes, how-tos) into its own section, and move it back, so that the app never reads it and my list shows only real specs. *(Added 21 Nov, chat 07: Not Requirement Specs, Figma version 17. 3.82, chat 08: such a page says "Mise en Place: Not a Requirement Spec" under its title.)* | Must |
| US-19 | As a BA, I want a log of every change I decided on (when, which doc and versions, what changed, why, my decision and who was told), so that I can look back at it later. *(Added 21 Nov, chat 07: Change Log was built without a story.)* | Must |
| US-25 | As a BA, I want everything in Mise en Place to belong to one space, because a space is one project (its docs, what the app learned, the questions, the change log, the sample data, and what the AI reads and finds), so that another project never mixes in or gets flagged by a change. *(Added 21 Nov, P5: Laras, "it's for one project, if you have another project, everything would be different". Only the AI budget is per site.)* | Must |

### The team (programmers and testers on the tickets)

| ID | Story | MoSCoW |
| --- | --- | --- |
| US-20 ★ | As a programmer or tester on an affected ticket, I want one comment with the change, a line for my ticket, the other affected tickets and links, and an @mention, so that I hear about it the way Jira already tells me. | Must |
| US-21 | As anyone in the space, I want to open the matrix page and see every function, the data it uses, and the missing letters, so that I can check before asking the BA. | Must |
| US-23 | As anyone in the space, I want a list of every function with its Jira ticket, what it does, its owner and its status, so that I can see what the app knows about each function. *(Added 21 Nov, chat 07: Function List was built without a story.)* | Must |
| US-24 | As anyone in the space, I want each requirement page linked to its ready version, its page history, its Jira ticket, the people on that ticket and the changes posted, so that I can trace a requirement to its work. *(Added 21 Nov, chat 07: Traceability was built without a story.)* | Must |
| US-22 | ~~As someone who can't edit the doc, I want to see the doc's state under the title but not mark it ready or review it, so that only the doc's editors decide.~~ *(Removed 20 Nov, chat 07: Laras: too much for now.)* | Removed |

### Someone trying the app (a judge on an empty site)

| ID | Story | MoSCoW |
| --- | --- | --- |
| US-30 ★ | As a judge, I want to click "Load Sample Data" on the app's page and get the sample pages and their linked Jira tickets, with nothing learned yet, so that I can try the whole flow myself. *(Changed 20 Nov, chat 07: no fixed numbers.)* | Must |
| US-31 ★ | As a judge, I want the empty matrix page to say how to start, so that I'm not lost on an empty site. | Must |
| US-32 | As a judge, I want "Load Sample Data" to be safe to click twice, so that I don't get duplicate pages or tickets. | Must |

### The app's developer (Laras) and the AI budget

| ID | Story | MoSCoW |
| --- | --- | --- |
| US-40 | As the app's developer, I want a cap on AI spending for each site, so that I don't get a surprise bill. | Must |
| US-41 | As a BA, I want to be told plainly when the site's AI budget is used up, and what still works, so that I'm not left waiting. | Must |

### After the core

| ID | Story | MoSCoW |
| --- | --- | --- |
| US-50 | As anyone on the team, I want to ask the app's Rovo agent whether a change touches my function (for example "Does the phone-number change touch my function?") and get an answer with links, so that I don't have to ask the BA. | Should |
| US-51 | As a BA, I want the AI, knowing the whole project, to turn the gaps in my docs and what my docs don't say yet into questions, and to keep track of what I do with each one ("Ask the Client", "Comes in a Later Doc", "Not Needed", the client's answer), with "waiting for the client" shown on the affected tickets, so that nothing is missed. *(20 Nov, chat 07: the AI adds questions about what the docs don't say. 21 Nov, chat 08, Figma version 22: their own page, Docs → Questions From the AI, in three sections, New · Waiting for the Client · Closed; nothing disappears; the client's answer is typed in a window and seen again with "See the Answer"; Move Back. Built in 3.78–3.81. 3.82: each CRUD Check gap is a question too, written by the AI (mock text until P6), with a "CRUD Check" link back to its table; the AI doesn't ask the same thing twice. Not built: "waiting for the client" on the tickets; the AI re-checking the questions when a doc changes (a change can answer one or fill a gap) (P6).)* *(3 Dec, U9: built. A new doc or a decided change closes the open questions it answers, "Answered by a Doc" (window: Answer + "Written by the AI", Answered in, "Found on {date}."); a change's new questions go to New; each posted comment says "Waiting for the client: {question}" for its doc's waiting questions.)* *(21 Nov, P5: Must. Laras: "it's what we're going to build, it's the heart of everything".)* | Must |
| US-52 | As a BA, I want a list of places in the ready docs that still say the old thing, with a link and a suggested fix, so that I can tidy them up. | Should · cut 2 Dec, back 4 Dec (U10, PLAN §4) |
| US-53 | As a BA, I want to click "Apply" on a simple fix, so that the app writes it into the page for me. | Could · cut 2 Dec (Won't, PLAN §4) |
| US-54 | As someone who can edit a doc, I want to fix a misread cell on the matrix page, so that the matrix is right without telling anyone. | Could · cut 2 Dec (Won't, PLAN §4) |

---

## 2. Screen inventory

*Updated 21 Nov 2026 (chat 08) to match the prototype as built (3.84.0). In Forge, a "screen" is a **module**: a piece of the app that Atlassian shows in a fixed place.*

| ID | Screen | Where it lives (Forge module) | Stories |
| --- | --- | --- | --- |
| S-01 | **Status under the page title** ("Mise en Place: <status>") and its **status window**: every status and what it means, plus "Open This Doc in Mise en Place" | `confluence:contentBylineItem` (window: a modal) | US-01, US-18, US-41 |
| S-02 | **Is This Doc Ready?** | the doc window, opened by Mark as Ready in Docs in This Space | US-02 |
| S-03 | **What the App Learned** (one block per function: Table · Field · What It Does, "Learned by the AI") | same window, after the AI reading | US-04, US-05 |
| S-03b | **Ready window** (what the app knows about a ready doc + "See in Data Dictionary") | the doc window, opened by See What It Learned | US-04, US-21 |
| S-04 | **See the Change** (the hero view): What Changed · Functions Affected + Maybe Affected · Why · Who Is Informed · example comment · Tell Nobody / Decide Later / Post to N Jira Tickets; then Posting · Posted · Posted on X of N | the doc window, opened by See the Change | US-08 – US-16 |
| S-05 | **App page** with its own menu. *Docs:* Docs in This Space (+ Not Requirement Specs), Questions From the AI (+ "Add the Client's Answer" and "The Client's Answer" windows). *What the App Has Learned:* CRUD Matrix, Data Dictionary, Function List, Traceability, CRUD Check, Change Log. *Try It:* Get Started, Prototype Controls (P4 only). The AI budget line on top | `confluence:spacePage` | US-06, US-17, US-18, US-19, US-21, US-23, US-24, US-25, US-30, US-31, US-32, US-40, US-41, US-51 |
| S-06 | **Jira comment** (not our screen; we design its words, `src/comment.ts`) | a Jira comment posted by the app | US-20 |
| S-07 | **Rovo agent** (Rovo's own chat; we write the instructions and actions) | `rovo:agent` | US-50 |

Not built yet (Should/Could): old-thing places (US-52, U10 from 4 Dec), "Apply" (US-53), cell fixes (US-54). The Rovo agent (US-50) was built in U8.

### States each screen has

| Screen | States |
| --- | --- |
| S-01 | Writing · Ready, Watching for Changes · Change to Review · AI Budget Used Up · Couldn't Check the Edit · Not a Requirement Spec |
| S-02 / S-03 | Is This Doc Ready? · reading · What the App Learned · saved · No Functions Found · Couldn't Read This Doc · AI Budget Used Up. Closing while the AI reads = nothing saved |
| S-04 | Draft (one format for every edit; an edit that touches nothing = 0 functions) · posting · Posted on N Tickets · Posted on X of N + Try Again · Kept for Later · Closed, Nobody Told |
| S-05 | Nothing learned yet (opens on Get Started) · loading sample data · learned · search with no match · empty sections hidden in Questions From the AI |

---

## 3. Page flow

*Updated 21 Nov 2026 (chat 08) to match 3.84.0. Since chat 05 the Confluence page only shows the status; everything you do happens in Mise en Place (the app page). Arrows are labelled with what the person does (or the event that starts it). Diamonds are decisions.*

### 3a. Start and Learn

```mermaid
flowchart TD
    IN([Install the app]) --> S05["S-05 App page<br/>opens on Get Started while nothing is learned"]
    S05 -- "clicks Load Sample Data" --> MK[Sample pages + their Jira tickets]
    MK --> DOCS["Docs in This Space<br/>every page + its status"]
    DOCS -- "Not a Requirement Spec" --> NR["Not Requirement Specs section<br/>never learned; Move Back"]
    DOCS -- "clicks Mark as Ready" --> S02["S-02 Is This Doc Ready?"]
    S02 -- "Not Yet / closes" --> DOCS
    S02 -- "clicks Yes, Read It" --> BUD1{AI budget left?}
    BUD1 -- no --> OUT1["AI Budget Used Up"]
    BUD1 -- yes --> READ["The AI reads the doc<br/>with the project memory"]
    READ --> D3{Reading OK?}
    D3 -- "AI error" --> ERR1["Couldn't Read This Doc: Try Again"] -- "Try Again" --> READ
    D3 -- "nothing found" --> NONE["No Functions Found: tips"]
    D3 -- yes --> LEARN["S-03 What the App Learned<br/>Learned by the AI"]
    LEARN -- "changes a letter or removes a field" --> LEARN
    LEARN -- "clicks Save" --> READY["Ready, Watching for Changes<br/>(under the title and in Docs in This Space)"]
    READY --> KNOW["What the app knows:<br/>CRUD Matrix · Data Dictionary · Function List · Traceability · CRUD Check"]
    KNOW --> QS["Questions From the AI<br/>the AI's questions + every CRUD Check gap"]
    QS -- "Ask the Client" --> WAIT["Waiting for the Client"] -- "Add the Answer" --> CLOSED["Closed: Answered · See the Answer"]
    QS -- "Comes in a Later Doc / Not Needed" --> CLOSED
    CLOSED -- "Move Back" --> QS
```

### 3b. Find, Review and Tell

```mermaid
flowchart TD
    ED([Someone updates a ready page]) --> D7{Draft already open<br/>for this page?}
    D7 -- yes --> UPD[Update the same draft: ready version → newest]
    D7 -- no --> BUD2{AI budget left?}
    UPD --> BUD2
    BUD2 -- no --> OUT2["AI Budget Used Up<br/>the edit is kept for later"]
    BUD2 -- yes --> CHK["The AI reads the change with the project memory<br/>+ lookup in the matrix"]
    CHK -- "AI error" --> FAIL["Couldn't Check the Edit: Try Again"]
    CHK --> S01C["Change to Review"]
    S01C -- "clicks See the Change (Docs in This Space)" --> S04["S-04 See the Change"]
    S04 -- "Remove a function / Add a Maybe Affected / ticks people" --> S04
    S04 -- "Decide Later" --> S01C
    S04 -- "Tell Nobody" --> RELEARN
    S04 -- "Post to N Jira Tickets" --> POST[Post one comment per ticket + @mentions]
    POST --> D9{All tickets posted?}
    D9 -- "some failed" --> PART["Posted on X of N: Try Again"] -- "Try Again" --> POST
    D9 -- yes --> RELEARN["The app learns the new version (US-13)<br/>matrix, dictionary, gaps; open questions checked again<br/>+ a Change Log row"]
    RELEARN --> READY2["Ready, Watching for Changes"]
    POST -. "Jira notifies the people" .-> S06["S-06 Jira comment on each ticket"]
```

What isn't real in the prototype yet (P6): the AI reading, the change, the re-learning and the posting are pretend; see PROGRESS.md "page check against the vision".

### 3c. After the core (Should)

```mermaid
flowchart LR
    ANY([Anyone in Rovo chat]) -- "asks whether a change touches their function" --> S07[S-07 Rovo agent]
    S07 --> ACT[Read-only actions:<br/>matrix + change log]
    ACT --> D10{Found an answer?}
    D10 -- yes --> ANS[Answer with links to pages and tickets]
    D10 -- no --> WHO["I don't know: ask the doc's BA"]
```

Exit points: the Jira comment (S-06) for the team, "Ready, Watching for Changes" for the BA, the Rovo answer for anyone asking.

---

## 4. G2 questions (answered 2026-11-19: Laras accepted all the proposals)

1. **US-22 (open question 6):** people who can't edit the doc see the state under the title but can't open Ready or Review. **Accepted.**
2. **AI budget line on the app page (S-05):** show "AI used on this site: $x of $y" so a judge sees the cap working. **Accepted.**
3. **An edit while the budget is used up:** keep the edit and check it when the budget is back, instead of losing it. **Accepted.**
4. **Where "waiting for the client" shows on a ticket (US-51, Should):** decided when that unit is planned (P5). Still open, on purpose. *(Decided 3 Dec, U9: one line per waiting question in the comment the BA posts, PLAN §6 Q12.)*
5. **Where Load Sample Data puts things (open question 8):** pages in the space where the app page was opened; tickets in a Jira space the judge picks from a list. **Accepted.**

---

## 5. P3 research notes (for S-04 Review)

### Round 10: is "one space is one project" common? (2026-11-21, P5)

Laras: "one space is one project, is it common?" (US-25). Pages read in Chrome unless marked.

**Answer:** yes, it's common, and Atlassian suggests it. But it isn't the only way: Atlassian also suggests putting a project as a page, with its sub-pages, inside a team's own space. So some teams keep several projects in one space.

| Source (date) | What it says |
| --- | --- |
| Atlassian guide, [Set up your site and spaces](https://www.atlassian.com/software/confluence/resources/guides/get-started/set-up) (Confluence Cloud; no date on the page) | Most organizations use a mix of team spaces, software project spaces, documentation spaces and knowledge base spaces. A project space keeps one initiative in one place, from product requirements and specs to meeting notes |
| Atlassian guide, [Project collaboration best practices](https://www.atlassian.com/software/confluence/resources/guides/best-practices/project-collaboration) (no date) | Two ways to set up a project: a space of its own (when several departments work on it), or a new page in the team's existing space (when one department runs it). With several projects in one space, keep them apart with the page tree |
| Atlassian docs, [Product Requirements blueprint](https://confluence.atlassian.com/conf95/product-requirements-blueprint-1573750361.html) (Data Center 9.5, last modified 13 Jun 2025) | The requirements index lists all the requirements pages in that space: Atlassian's own requirements template treats one space as one set of requirements |
| Atlassian Cloud docs, [Organize your space](https://support.atlassian.com/confluence-cloud/docs/organize-your-space/) (Confluence Cloud; no date), and the developer site's own template list for the CLINIC space (read-only REST call, 21 Nov) | **Cloud works the same** (Laras asked to check). Everything made from a blueprint gets its own index in the space's sidebar: a list of all those pages in that space. On the developer site, the "Product requirements" template comes with its partner "Product Requirements Index" template. Not watched live: making a test page would add pages to the site |
| Atlassian Community, [a Community Champion's answer](https://community.atlassian.com/forums/discussion/2992551/confluence-page-tree-structure-for-a-software-team-and-jira-integration-best-practices) (9 Apr 2025, 1 answer) | For a software team's space: 6–8 top branches, one of them "Projects & Roadmaps" with the active projects. Several projects in one team space |
| Atlassian Community, [Jira projects become spaces](https://community.atlassian.com/forums/Jira-articles/Evolving-Jira-terminology-Projects-will-soon-be-Spaces/ba-p/3034977) (rollout from 1 Sep 2025; search result only, not opened) | Jira's "projects" are now called "spaces", the same word as Confluence uses. Laras's site already says "Jira space" |

**What it means for Mise en Place**
- A team with one space per project (Atlassian's "project space"): US-25 fits exactly.
- A team with several projects in one team space: one matrix per space would mix them. Made-up example: two projects in one space both have a "Customer" table, and a change in one flags the other's functions.
- The hackathon is safe: the sample data and the demo use a space of their own.

**Recommendation (the smallest change):** keep US-25 as it is, and add one line to the setup instructions (README, P7): use one Confluence space per project. **Not now:** a project as a page tree inside a shared space (for example, the BA picks the project's top page). That's a bigger change, for after the hackathon.

### Round 9: how teams keep track of questions for the client (2026-11-21, G4, chat 08)

Laras, looking at What the App Has Learned → CRUD Check → Questions From the AI (3.77.0): an answered question leaves the list, so she can't keep track. Her idea: a list of questions with what she'll do about each one (asked or not yet); nothing disappears, a question moves to another section, where she can type the client's answer straight in; and all of it in its own menu item. She asked: "isn't it supposed to be like that?" Read in Claude in Chrome (looking only) or from search-result text, as marked. No 2024–2026 study asks BAs how they track client questions; the evidence is how tools and templates do it, plus 2025–2026 papers on AI-written questions.

**Answer: yes.** Every tool and template keeps every question, gives it a status (what is being done about it), and writes the answer on the question itself. Nothing is deleted: an answered or dropped question changes status and stays findable.

| Source (date) | What it does | How read |
| --- | --- | --- |
| Atlassian, [Product requirements (PRD) template](https://www.atlassian.com/software/confluence/templates/product-requirements) (current, undated) | A questions table in the requirements page, "so you don't lose track of them"; when answered, the answer **and the date answered** go in the same row | Read in Chrome |
| Autodesk Build, [Process RFI](https://help.autodesk.com/view/BUILD/ENU/?guid=Process_RFI) (current, undated). An RFI is a formal question to the client or designer | One RFI list with statuses: Draft · Open (in review) · Open Answered · Closed, and **Void** when the question no longer matters; the official answer is recorded on the RFI; Closed can be reopened; "Ball in court" shows who must act next; RFIs are their own tool in the project menu | Read in Chrome |
| Procore RFIs ([glossary](https://support.procore.com/products/online/user-guide/project-level/rfi/glossary-project-rfis), [filter RFIs](https://support.procore.com/products/online/user-guide/project-level/rfi/tutorials/search-for-and-filter-rfis), [release notes](https://support.procore.com/products/online/user-guide/project-level/rfi/release-notes), 2025 change) | Statuses Draft · Open · Closed, filtered in one list; even a deleted RFI keeps its status and can still be filtered; its own tool in the project menu | Search-result text |
| Jira Service Management ([community lesson](https://community.atlassian.com/learning/lesson/set-up-requests-and-queues); [KB](https://support.atlassian.com/jira/kb/comments-not-updating-status-in-jira-service-management-cloud/)) | A "Waiting for customer" status in the default workflow, and a default queue of work "waiting on the customer": Atlassian's own words for "asked, no answer yet". A queue = a saved list per status (Laras's "another section") | Search-result text (community source for the queue name) |
| GitHub Discussions ([moderating](https://docs.github.com/en/discussions/managing-discussions-for-your-community/moderating-discussions), [search](https://docs.github.com/en/search-github/searching-on-github/searching-discussions)) | Answered questions stay; the answer is highlighted on the question; "Unmark as answer" undoes it; filters `is:answered` / `is:unanswered` | Search-result text |
| Issue-log templates ([Asana](https://asana.com/templates/issue-log), [Project Management Compass](https://projectmanagementcompass.substack.com/p/issue-log-tracker); undated) | Status, owner, dates, and the final answer kept, so the same question isn't asked twice | Search-result text (vendor and blog) |
| Shen, Singhal, Breaux, [arXiv 2507.02858](https://arxiv.org/abs/2507.02858) (Jul 2025, IEEE RE 2025, controlled experiments) | AI-written follow-up questions were as clear, relevant and informative as people's, and better when guided by known interviewer mistakes | Search-result text |
| [arXiv 2610.13022](https://arxiv.org/pdf/2610.13022) "Don't Guess, Just Ask" (Oct 2026) | Asking good questions is only half; using the answers correctly afterwards is equally critical | Search-result text |
| Copilot4DevOps reviews ([Capterra](https://www.capterra.in/software/1066066/copilot4devops), undated) | A user: some generated questions "felt too broad" for a small project | Search-result text |
| Our own (internal/codegeist-2026-logic.md §6; IDEA-GLIMPSES 95, 129) | Three choices; "closed questions aren't asked again"; if the answer changes the doc, the normal change flow runs. Laras: "I want somebody to tell me whether I'm missing something, so I can ask the customer for clarification right away" | — |

**Findings**
1. **Keep every question.** All sources keep closed questions; Autodesk and Procore even keep void and deleted ones findable. Today's app deletes them from view (KVS `answered` list), which is what Laras ran into.
2. **A status per question, shown as lists by status.** RFI tools: one list + a status filter. Jira Service Management: a queue per status. Laras's "sections" are the same idea; our app already does it in Docs in This Space (the "Not Requirement Specs (n)" section, with Move Back).
3. **The answer is written on the question**, with the date (Confluence template, Autodesk, GitHub). Laras's "fill in the answer directly" matches.
4. **"Asked, waiting" is its own state**, with who must act next (Autodesk "Ball in court", Jira "Waiting for customer"). In our app it's always the client, so the state name is enough.
5. **A dropped question isn't deleted** (Autodesk Void, logic §6 "Not needed"), and a closed one can be reopened (Autodesk, GitHub).
6. **Its own place.** RFI tools put questions in their own tool in the project menu; Confluence's template keeps them per page. Ours come from every doc, so one place for the whole space fits (Laras's own menu item).
7. **AI questions:** they can be as good as a person's (Shen 2025) but can be too broad (Capterra). Using the answer afterwards matters as much as asking (2610.13022).

**Recommendations (smallest change; checked against 0, 1 and 1000 questions)**
- R1. Questions get their own menu item; the CRUD Check page goes back to the CRUD table only. (finding 6)
- R2. Nothing disappears. One view, three sections by status, each with a count: not decided yet · asked, waiting for the client · closed. Picking "Ask the Client" moves a question to the second section; "Comes in a Later Doc" or "Not Needed" moves it to the third. (findings 1, 2, 4, 5)
- R3. In the waiting section, the client's answer is typed in the row (text box + Save), and the app saves the date asked and the date answered. Saving moves it to closed, with the answer shown. (finding 3)
- R4. Closed rows show the outcome (the answer, Comes in a Later Doc, or Not Needed) and a Move Back, the same as Not Requirement Specs. (finding 5)
- R5. 1000 questions: 20 per page per section, the shared search box filters by question or doc; 0 questions: an empty state. (design-for-real-data)
- All new words (menu item, section titles, column titles, empty state) go to Laras in the Figma drawing first. Claude's word proposals: menu "Questions From the AI" (the heading she already saw); sections "New (n)" · "Waiting for the Client (n)" (Jira's wording) · "Closed (n)"; column "Action" (as in Docs in This Space) instead of "Your Answer".
- **Not now:** owners and due dates (one BA), reminders, a full conversation per question (RFI responses), "waiting for the client" on the Jira tickets (logic §6 step 4; posting is pretend until P6, decide in P5), the CRUD Check's own missing letters as questions (logic §6 step 1, P5), the AI using the answers to suggest doc edits (finding 7; for now the BA edits the doc and the change flow runs).

### Round 8: how tools show a big CRUD matrix (2026-11-20, G4, chat 07)

Laras: "what if we have 1000 things?", then "last time, in my project, the table was 35", then "can you do research?". Question: how do tools show a CRUD (or relationship) matrix with many tables?

**Answer:** they never show it all at once. They split it into pages of rows **and columns**, hide what's empty, and let people filter. Sideways scrolling is the last resort.

| Source (date) | What it does with a big matrix | How read |
| --- | --- | --- |
| Sparx WebEA, Relationship Matrix ([16.1 guide](https://sparxsystems.com/enterprise_architect_user_guide/16.1/the_model_repository/webea_matrix.html); current guide 17.2) | When rows and columns don't fit on one screen, the matrix is split into pages; rows and columns per page are set in Matrix Options; avoid very large pages (e.g. more than 200 × 200 cells) | Search result text (the page didn't render as text in Chrome) |
| Sparx EA forum ([thread](https://sparxsystems.com/forums/smf/index.php/topic,46037.0.html)) | Users with thousands of elements get slow or hanging matrices; the fix is to scope the matrix to one package and fewer element types | Search result text |
| Prolaborate, Sparx's web portal ([matrix docs](https://prolaborate.sparxsystems.com/resources/v5-documentation/matrix)) | "Hide Empty Source" (on by default) and "Hide Empty Target": hide rows and columns with no relationship | Search result text |
| Forge UI Kit DynamicTable ([docs](https://developer.atlassian.com/platform/forge/ui-kit/components/dynamic-table/), updated 23 Jul 2025) | No built-in sideways scroll; it can be added with a Box (`overflowX: auto` + a fixed width), but Atlassian recommends simplifying the table first (the scroll is hard to notice). No frozen first column | Read in Chrome |
| Data-table guides ([LogRocket](https://blog.logrocket.com/ux-design/data-table-design-best-practices/), [Morningstar design system](https://designsystem.morningstar.com/legacy/v/2.34.0/ux-patterns/responsive-data-tables.html); older, undated) | If you scroll sideways, freeze the first column; scrolling is the last resort; important columns first | Search result text |
| Jira traceability apps ([TraceabilityX](https://marketplace.atlassian.com/apps/1211138/traceabilityx-for-jira), [Links Explorer](https://marketplace.atlassian.com/apps/1211120/links-explorer-traceability-matrix-hierarchy-dependency), Cloud release 27 Aug 2026) | Filters (issue type, a saved Jira filter), Table and Matrix views, CSV export | Marketplace listings (vendor text) |
| Our round 3 | People read one table's column after a change; filters, and hiding empty rows | — |

**Recommendation (smallest change):** Figma version 20: table columns 10 at a time, A to Z, the function names always on the left, functions 20 per page as today; the search keeps only the tables that matter (version 19b). This is what Sparx does, and it needs no sideways scroll. In our app a table only exists because some function uses it, so no column is ever empty overall ("hide empty" comes free). Replaces 19a (the 10 most used + a line).

**Not now:** sideways scroll (Atlassian advises against it; the function names would scroll away), saved views, choosing columns by hand, grouping tables (we have no groups), CSV export.

### Round 7: is the "Ready, Watching for Changes" window what a BA wants to see? (2026-11-20, G4, chat 06)

Laras: "is it really the information that somebody like me wants to see", then stop before Figma. Claude in Chrome only, looking only. Jama's blog was behind a bot check again (skipped). No 2024–2026 study asks BAs what they want on one requirement's page. The evidence is (a) user studies of AI memory, the closest thing to "what the app learned", and (b) what comparable tools put on one item's own page. Treat it as direction.

**What the window shows today (3.58.0):** Purpose · Data It Uses (Data, What It Does, Where It's Written) · Rules · Linked ticket. All of it is the doc's own content, as the AI read it.

**Findings**
1. **People want to ask an AI what it knows and get a clear answer, see where each thing came from, and fix it.**
   - Zhang et al., [arXiv 2508.07664](https://arxiv.org/abs/2508.07664) (11 Aug 2025, interviews n=18): worries about the accuracy of what is remembered; users want to review, edit and delete memories, and to see how they are used.
   - Chen et al., [CHI '26](https://grady.uga.edu/research/ai-never-forgets-exploring-users-perceptions-of-ai-memory-and-chatgpts-memory-feature/) (Apr 2026, interviews n=20 ChatGPT users): most were surprised by what ChatGPT remembered about them; a strong need for visibility, transparency and control.
   - Mistral, [Memories](https://mistral.ai/news/memory/) (2 Sep 2025, the company's own user research, n not given): people want to ask what it knows; some want a citation to the exact file; recall should show where it came from and why it matters; memory should stay scoped to the project, visible and editable.
2. **Tools put an item's connections on the item's own page, so you see what a change would touch before you make it.**
   - Jama Connect help ([status indicator](https://help.jamasoftware.com/en/manage-content/coverage-and-traceability/relationships/relationship-status-indicator.html), [impact analysis](https://help.jamasoftware.com/en/manage-content/coverage-and-traceability/impact-analysis.html); current, undated): the single item view shows how many items are linked above and below it, red when a link is missing or suspect; Impact Analysis runs from that same view, before the item is changed.
   - Requirement Yogi: the requirement detail shows a dependency graph with the linked requirements and Jira issues ([Jan 2025](https://docs.requirementyogi.com/cloud/january-2025)); its History panel counts Jira dependencies, and it counts page links ([Apr 2025](https://docs.requirementyogi.com/cloud/april-2025)).
   - Tableau Catalog ([lineage help](https://help.tableau.com/current/online/en-us/dm_lineage.htm), current, undated): a data asset's page shows who else uses the data, so a change's impact can be judged; picking one field narrows it to what depends on that field; the owners at the end can be emailed about the change. The closest match, because our window is about data too.
3. **Searching costs time.** Atlassian [State of Teams 2025](https://www.atlassian.com/blog/state-of-teams-2025) (2025, n=12,000 knowledge workers + 200 executives): a quarter of their time goes to searching for answers. Today "who else uses this data" is only in the Data Dictionary view, behind the search box.
4. **Which version the knowledge is from:** Requirement Yogi baselines (Apr 2025) answer "what exactly did the requirement say at release X"; round 6 finding 5 (verified pages).
5. **Laras's own words point the same way:** "it shows which other documents are affected" (IDEA-GLIMPSES 16); "in one hand… when I click that change, it's all there" (21–22); as a BA she kept the links between docs and tickets in her head. The window repeats what the doc says (the BA wrote it), but not what she had to remember: what else depends on it.

**Answer: partly.** The window shows what the AI read, which people do want (finding 1). It doesn't show what the doc is connected to: every comparable tool shows that on the item's page (finding 2), and a BA otherwise keeps it in their head (finding 5).

**Recommendations (smallest change; checked against 0, 1 and 1000 fields)**
- R1. Keep Purpose, Data It Uses, Rules and Linked ticket (finding 1).
- R2. Add one column to Data It Uses: **Also Used By**, the other functions that use the same field. The app already knows it (the Data Dictionary's "Used By", minus this doc). Names up to 3, then "+N more" (the posting line's pattern); nobody else → "—". 1000 fields → still 20 rows per page. Example: `Patient · Phone number · C Creates · Also Used By: Edit patient profile, Send reminder SMS`. (findings 2, 3, 5)
- R3. Round 6 R1–R3 still hold: the words from the doc instead of "Where It's Written" (finding 1), the Data Dictionary's columns, and "Learned by the AI" + "From version 1, marked ready by …" (finding 4).
- Not now: a dependency graph (Requirement Yogi); link counts and red flags (Jama; they need link rules the app doesn't have); the ticket's status and its people (See the Change and Jira show them); this doc's change history (the Change Log has it); emailing people (the Jira comment does that).
- Already on the open list: a way to fix what the AI got wrong (finding 1; page-flow gap 4 "no way back from Ready to Writing", US-54).
- **Decided (Laras, chat 06):** "Also Used By" repeats the Data Dictionary, so it isn't added. The table keeps only Table · Field · What It Does, with a "See in Data Dictionary" link under it (the connections are one click away). "From the Doc" isn't added either: checking the AI's reading happens in What the App Learned, which keeps "Where It's Written". Layout: Figma version 9. Drawn as version 11 (node 25-2).

### Round 6: how people want to see what the AI learned from a doc (2026-11-20, G4, after Laras asked about the "Ready, Watching for Changes" window)

Claude in Chrome only, looking only. Jama's blog was behind a bot check and was skipped. No study is about requirements docs specifically; the closest evidence is on checking AI answers against their source, and on human review of AI-extracted fields.

**What the window shows today (3.58.0):** the heading "Ready, Watching for Changes", the Purpose, then a "Data It Uses" table. Each row has: Data (the field, with its table and the doc's other name underneath), What It Does (letter + verb), and Where It's Written (a location like "Steps, step 5"). Then the Rules, and "Linked ticket".

**Findings**
1. **The exact source sentence beats a location.**
   - [Lin, Zeighami, Parameswaran, arXiv 2608.25210](https://arxiv.org/html/2608.25210) (VLDB, Aug 2026), user study with n=8, four document types. Showing the minimal source sentences behind an LLM answer scored **4.75/5** for usefulness. Search-like evidence scored **3.1/5**: "This looks more like a search result than provenance; provenance should explain why this answer."
   - Without good evidence, people fell back to keyword search, which took several passes.
   - Long evidence was hard to read: highlight the part that matters.
2. **Put the evidence next to the claim. People rarely click sources.**
   - [NN/g "Explainable AI in Chat Interfaces"](https://www.nngroup.com/articles/explainable-ai/) (12 Dec 2025): sources should sit next to the specific claim and link to the relevant part.
   - Well-cited output makes people *overtrust*. One participant praised the sources and never clicked one.
   - Set expectations that the AI can be wrong.
3. **Human review of AI-extracted fields.**
   - [Parseur, HITL best practices](https://parseur.com/blog/hitl-best-practices) (Sep 2026). There are three lanes: straight-through, field-level review, and full manual. In field-level review, "the reviewer sees that field and nothing else". Confidence is not correctness (a 2026 benchmark found models overconfident), so rules and risk decide what a person checks.
   - "Did the AI read this correctly?" is a separate job from "what should we do about it?".
4. **Requirements AI tools show each result with its "why".**
   - Copilot4DevOps Impact Assessment ([May 2025](https://copilot4devops.com/ai-impact-assessments); videos Oct 2026): each affected item with an impact rating, an explanation of why, suggested tasks, "Analyze Next Level", and export to Word/PDF.
5. **Knowledge is trusted when you can see when it was last checked, and who checked it.**
   - Confluence Verified Pages ([Community, 8 Apr 2024](https://community.atlassian.com)): the owner verifies a page, and automation un-verifies inactive pages.
   - A Marketplace page-attestation app (11 Nov 2026): "editing a page after sign-off makes its attestation stale."

**Recommendations (only what changes the core view; tested against 1 and 1000 fields)**
- R1. Replace "Where It's Written" (a location) with **the sentence from the doc the AI used** (the evidence), cut to one line, with the full text on hover. Example row: `Patient · Full name · Reads · "5. The system shows the patient's full name and date of birth."` (findings 1, 2)
- R2. Use the **same columns as the Data Dictionary**: Table, Field, What It Does, then the evidence. No second line under the field. This fixes the uneven row heights, and it scales: 20 rows per page. (One component per job.)
- R3. Make it clear this is the AI's reading, and of which version: a "Learned by the AI" tag (same look as "Written by the AI"), plus one line "From version 1, marked ready by Maya Lestari, 19 Nov". It moves to the new version when a change is posted. (findings 2, 5)
- Not now: confidence scores (finding 3: not reliable), impact ratings, drill-down, export (finding 4: those belong to the change review and to big change boards), and a separate "what changed in its knowledge" view (the Change Log covers it).
- For later, in "What the App Learned" at Mark as Ready (not this window): show only what needs the BA's decision first (the same-data questions, missing parts), and the rest as a plain list (finding 3).

### Round 5: how people want to see what changed (2026-11-20, G4, after Laras asked)

Claude in Chrome only, looking only. It builds on round 2 (field-level "old → new" first, the redline one click away). **No 2024–2026 user study** compares ways of showing document changes (summary vs. diff, side-by-side vs. inline); the evidence is product behaviour plus user complaints. Treat it as direction.

**What's new since round 2**

1. **Every big tool added an AI "what changed" summary in 2025–2026.**
   - Google Drive "Catch me up" (Workspace Updates and press, 3–5 Jun 2025): a badge next to a Doc. It summarises edits and comments since *your* last view.
   - Word: Copilot summarises recent comments and edits in the chat pane, and the Activity tab is retired. Roadmap 489825, GA Sep 2026, marked launched ([Windows Forum, 7 Oct 2026](https://windowsforum.com/news/copilot-in-word-summarizes-recent-comments-and-changes-in-chat-as-activity-tab-retires.447580/)).
   - Confluence's new version history (Feb 2026): a Rovo summary plus compare (round 2).
2. **Users say the AI summary is not enough on its own.**
   - Confluence: "not everything needs an AI summary and AI summaries do not replace precise in-line edit tracking". The summary "wasn't precise enough", and small edits got "too small to reflect" ([Community, 26 Feb 2026](https://community.atlassian.com/forums/discussion/3198274/how-to-see-very-precise-changes-in-version-history-after-this-latest-release); same complaint 24 Feb 2026; Jira suggestion CONFCLOUD-83838). The accepted answer got precision by asking for one version's changes: "1 table cell from N to Y, which cell in which table".
   - Word: Microsoft's own FAQ warns the AI can misread. "A summary can soften a reviewer's strong objection or miss one comment." There is no defined time window for "recent" (Windows Forum, 7 Oct 2026).
3. **Changes are reviewed as a list, each item jumping to its place.**
   - Draftable Compare ([help, v26.x, 2026](https://help.draftable.com/hc/en-us/articles/32514479509785-Using-the-Redline-Change-List-to-review-filter-tag-add-notes-and-export-your-changes)): one card per change. A click jumps to the spot and highlights it. Next / Previous. Filter by type (inserted, deleted, replaced, moved) and by place (table, header). Tags (Reviewed, Pending, Rejected), notes, and a Changes Report.
   - A Confluence page-compare app ([Community, 10–23 Sep 2026](https://community.atlassian.com/forums/discussion/3286613/how-to-compare-two-different-pages-in-confluence-cloud), the vendor's own post) has Unified or Side-by-side, Previous / Next, and a "Last viewed" entry **under the page title** to compare with the version you last saw. Its advice: look at the surrounding text, not only the changed value. "A visual difference identifies a change; the reviewer still decides."
4. **Side-by-side or inline:** no study found. Practitioners say inline is fine for small edits and side-by-side for rewrites (Claude Code GitHub issue, Aug 2026; matklad, Oct 2023, old). Our changes are mostly field-level and small.
5. **Explanations for domain experts** ([NN/g, 3 Jul 2026](https://www.nngroup.com/articles/crafting-ai-explanations/), the BA's role here): plain words tied to their work, highlights, comparison with cases they know, a **simple flag** when something looks off ("Wrong facts / Outdated / Unclear"), and a way to correct the AI so it improves.
6. **Figma Dev Mode** (figma.com/dev-mode; handoff guides, Sep–Nov 2026): developers watch "Ready for dev", and run Compare changes on anything that flips to Changed. There's a feed of updates for developers. Same flow as ours: Ready, then Changed, then see the change.

**Recommendations (proposals for the "See the Change" window and the Jira comment)**
- R1. Keep the order: the AI sentence, then the exact before → after, then where it is (round 2, confirmed).
- R2. Make each row exact and placed: where it is in the doc (for example "Field table, Phone number row") and its own "Show on the Page", which opens the page with that spot highlighted (Confluence complaints, Draftable).
- R3. Name the two versions compared: the ready version the team builds from, and the new one. Never a vague "recent" (Word).
- R4. Keep "Written by the AI", and let the BA correct the sentence before posting (Word caution; GitHub and Linear in round 2).
- R5. Never hide a small edit: a wording fix still shows its exact before → after (Confluence "too small to reflect").
- R6. When a change has many rows: a count by kind ("3 changed · 1 added") and Next / Previous (Draftable).
- R7. Maybe Affected: the "why" in plain words (built), plus a "Not Affected" flag that teaches the clone not to suggest it again (NN/g).
- R8. The Jira comment leads with the exact before → after, not the AI prose, and links straight to the highlighted spot.

### Round 4: what to manage for requirements and their changes (2026-11-19, G4, after Laras asked)

Three research agents, Chrome only, looking only. **Evidence is thin:** the standards' own texts (BABOK v3, IREB syllabus, ISO 29148, Wiegers) were paywalled or unreadable, so several items come from secondary sources; Jama was behind a bot check; recent survey numbers on what BAs keep are paywalled (IIBA 2025/2026) or unpublished (NaPiRE 2024-25). Treat it as direction, not percentages.

**For the requirements (what is agreed)**

| What to manage | Who names it | In the app (3.6.0) |
| --- | --- | --- |
| Requirement list with ID and details (status, owner, source, version) | BABOK v3 (2015, old), IREB CPRE 3.2 (Feb 2024, search summary), ISO 29148:2018 (reconfirmed 2024), Wiegers (old); tools 7 of 7 | Function List: ID, state. No owner yet |
| Status (draft → ready → built) | BABOK, IREB, Wiegers | State column |
| Baseline (the agreed version) | BABOK, PMBOK 8 (Nov 2025), Wiegers; tools 6 of 7 (Modern Requirements, DOORS Next, Requirement Yogi Apr 2025, Visure, Codebeamer, R4J) | The Ready click; "Ready Version" in Traceability |
| Version history, what changed since the baseline | IREB; tools 6 of 7 (Yogi "Modification Matrix", May 2025) | Confluence page history; the Change Log. No history link yet |
| Traceability and coverage gaps (doc ↔ ticket ↔ test) | All standards; tools 6 of 7 | Traceability tab. No tests (Won't); no "missing ticket" warning |
| Priority | BABOK, IREB, Scrum Guide 2020 | Jira already has it: skip |
| Glossary or data dictionary | Tools 0 of 7 | The app learns other names ("patient mobile" = Phone number) but doesn't show them |
| Open questions, out of scope | Atlassian's own product requirements template (undated) | CRUD Check is the start; step 6 (Should) |
| Which function uses which data (CRUD matrix) | None of the standards or tools checked | CRUD Matrix: the app's own |

**For the changes**

| What to manage | Who names it | In the app (3.6.0) |
| --- | --- | --- |
| Change request: who asked, why | Wiegers (old), BABOK (secondary); tools 2 of 7 | "Why" in the Review |
| Impact analysis | BABOK "Requirements Change Assessment" (secondary); tools 4 of 7, mostly a walk along hand-made links | Find and the Review: the core |
| Decision and who decided (approve, reject, defer) | BABOK Approve Requirements, Wiegers, PMBOK 8; tools 4 of 7 (review and sign-off) | Post / Decide Later / Not a Change, "by Maya Lestari" |
| Tell the people | BABOK (round 2) | The Jira comment |
| Update the baseline and links after the decision | BABOK (secondary) | The matrix updates; the ready version moves |
| Change log | PMBOK 8 (Nov 2025, errata Apr 2026); tools 4 of 7 (audit trail) | Change Log tab |
| Stability (unchanged ÷ all requirements) | PMBOK 8 | Not shown |

**What real teams find hard**
- Trace links: kept by hand, they go stale, and nobody owns them; agile teams trace less; teams reuse Jira-style tools instead of buying one. Ruiz, Hu and Dalpiaz, [Requirements Engineering](https://link.springer.com/article/10.1007/s00766-023-00408-9) (Nov 2023, just before 2024, survey n=55 + 14 interviews; the newest found).
- What they lack: easy access to the information behind each requirement, and automatic help with links, checked by a person (same study).
- Recording changes is a core BA job. Teams record either the full new state, only the change (delta), or a mix; it depends on the project. Gobov et al., [IJITCS 18(3)](https://www.mecs-press.org/ijitcs/ijitcs-v18-n3/v18n3-7.html) (Jun 2026, survey n=324 BAs; abstract only). The app keeps both: the page is the full state, the Change Log is the delta.
- No 2024-2026 source counts how many teams keep a glossary, decision log, CRUD matrix or open-questions list.

**Not for this app:** formal sign-off and e-signatures, change control boards, locked baselines, variants and reuse (Polarion, Codebeamer, Visure: compliance scope). Test tracing stays Won't.

Sources also: [Modern Requirements4DevOps features](https://www.modernrequirements.com/products/modern-requirements4devops-features/) (2026); [DOORS Next link validity](https://www.ibm.com/docs/SSYMRC_7.2/com.ibm.jazz.vvc.doc/topics/c_linkval.html) (Jan 2026); [Requirement Yogi Apr 2025](https://docs.requirementyogi.com/cloud/april-2025); [R4J](https://www.easesolutions.com/r4j); [Visure baselines](https://visuresolutions.com/features/requirements-baseline-management-software/); [Atlassian PRD template](https://www.atlassian.com/software/confluence/templates/product-requirements); [PMBOK 8 errata](https://www.pmi.org/-/media/pmi/documents/public/pdf/pmbok-standards/pg8-errata---second-printing.pdf) (Apr 2026); [ISO 29148](https://www.iso.org/standard/72089.html); [Scrum Guide 2020](https://scrumguides.org/scrum-guide.html); [CBAP study guide, Assess Requirements Changes](https://open-exam-prep.com/study-guides/cbap/requirements-life-cycle-management/assess-requirements-changes) (secondary).

### Round 2 (2026-11-19, after Laras asked "have you done research?")

Four research agents, Claude in Chrome only, looking only. Not reached: Reddit (blocked by the browser), Polarion's own docs, Jama Review Center, Requirements Yogi, R4J, the IIBA task card (a download), Atlassian DevEx full report (gated). Testers' needs are the thinnest part.

**What the four agree on**
1. **What changed comes first, one line per field: "Field: old → new".** Jama's version compare, Figma's Compare changes, a QA lead's "Earlier: / Now:" and the inverted pyramid all lead with it. The full redline stays one click away as proof (Jama "Hide details", Confluence compare). This matches Laras's order.
2. **Impact is shown inside the summary, not on another screen.** Jama, Polarion and DOORS all keep impact analysis on a separate screen; ours doesn't, and that's our edge. Mark the list as *suggested*: the best 2025 research tool finds 85.7% of affected requirements, not 100%.
3. **Each affected item gets its own action:** a "Checked" tick with a count (GitHub "Viewed"), and remove with an optional reason (IBM link validity, Modern Requirements).
4. **Who asked and why: optional, but asked for.** Change request forms make it mandatory, but no requirements tool asks for it at edit time. Keep it optional, with a pick list.
5. **Nothing is written until the person decides** (Polarion "Save and Suspect", the RoP Cascade preview). Our Post / Wait / Not a Change fits: Wait = "deferred" (ITIL), Not a Change = "withdrawn".
6. **The Jira comment is short, 5–8 lines:** the change first, then what it means for this ticket, then what to check, other tickets, why, a link to the page version, and one @mention. The full diff goes behind the link.

**New in the summary because of the research** (not in Samples 01–04)
- An Edited / Added / Removed tag on each field (Figma).
- **"What to Check"** for each function: the tests or acceptance criteria to look at again (aqua impact analysis 2026, the readers' research).
- Six common sources for "who asked": Client or Business Request; Missed in Requirements; Found in Testing; Regulation or Policy; Market or Priority Change; Technical Constraint (MDPI 2024, Smartsheet 2024, aqua 2026). Laras's two are the first two.
- @mention the assignee by default; watchers only if the BA ticks them (NN/g: noisy notifications get turned off).
- The comment ends "Suggested by the app, checked by [BA]", so readers can trust the list.
- The page name and version in every comment, so readers can trace it back (Modern Requirements).

**Novelty check (important).** Confluence already has **Rovo "Summarize changes"** ([support doc](https://support.atlassian.com/confluence-cloud/docs/summarize-changes-with-atlassian-intelligence/), read 19 Nov 2026). It writes prose about changes since *you* last visited, only when you ask, and skips macros, images and links. The new version history (Community, 28 Feb 2026) shows a red/green diff with a Rovo summary next to it. Nothing tells linked Jira tickets. A 29 Oct 2025 Community answer says to build it yourself with Automation plus a Rovo agent. **Gap that remains for us:** a summary pushed out when the page is published, field-level before → after, affected functions including unlinked ones, who asked, chosen readers, and one comment per ticket.

**A. Requirements tools**
- **Jama Connect.** [Compare versions](https://help.jamasoftware.com) (screenshot seen); "Clear suspect links" (18 Sep 2024); support article 40781365974541 (31 Oct 2025).
  - It shows a field-by-field grid, old version on the left and new on the right, with red/green text. Each version gets an automatic note like "Name changed from … to …". Users clear flags one by one or with "Clear All".
  - Adopt (US-09, US-20): one line per field, with the diff behind a toggle.
  - Adapt (US-15): Jama has an admin decide which fields raise a flag. We let the BA decide each time with "Not a Change".
  - Avoid (US-14): impact on a separate screen.
- **Siemens Polarion.** "2304 What's New" (Apr 2023, old); [RoP Cascade extension](https://extensions.polarion.com/extensions/501-rop-cascade) (May 2026).
  - On save, the editor picks plain save or "Save and Suspect". RoP Cascade previews which links will become suspect before anything is written.
  - Adopt (US-08, US-14, US-15): a preview first, and nothing is written until the editor confirms.
- **IBM DOORS Next.** [Link validity](https://www.ibm.com/docs) (11 May 2026 and 24 Sep 2026; text only).
  - A link becomes suspect when the upstream item changes. A person marks it valid or invalid, with a comment.
  - Adopt (US-10, US-11): a short reason with each decision.
  - Avoid: the Valid / Invalid / Suspect wording, which is too heavy for a BA.
- **Modern Requirements4DevOps.** [Blog](https://www.modernrequirements.com/blogs/managing-suspicious-requirements-with-automatic-flagging) (undated).
  - It puts a tag on linked work items, carrying the changed item's ID and revision. People remove the tag by hand.
  - Adopt (US-20): name the page and its version in the comment.
  - Avoid: a bare tag with no explanation.

**B. How change requests are written**
- **BABOK v3, "Assess Requirements Changes"** (via [The Functional BA](https://thefunctionalba.com/how-to-assess-requirements-changes/), 26 Jan 2025).
  - It checks fit with strategy, value and risk, then impact on related requirements, then cost, schedule and urgency. Telling stakeholders is part of the task itself.
  - Adopt (US-09, US-12).
  - Leave cost and schedule to approval boards.
- **Atlassian Confluence templates:** [ITSM change](https://www.atlassian.com/software/confluence/templates/itsm-change-management), [change plan](https://www.atlassian.com/software/confluence/templates/change-management-plan) and [DACI](https://www.atlassian.com/software/confluence/templates/decision) (undated).
  - The summary of the change comes first, then related tickets, then the people @mentioned. DACI has an "Informed" role.
  - Adopt (US-12): "Who Is Informed".
- **Smartsheet change request forms** ([link](https://www.smartsheet.com/content/change-request-form-templates), updated 15 Oct 2024).
  - Order: requested by → priority → description → reason → impact → decision.
  - Avoid (US-20): budget and timeline fields in the Jira comment.
- **ITIL 4 request for change** (via [CheckFlow](https://checkflow.io/blog/it-change-management-checklist), 11 Jun 2026).
  - Outcomes: authorise, reject, or defer.
  - Adopt (US-15): defer = Wait. Also adopt (US-20): name the test impact.
- **aqua, requirements impact analysis** ([link](https://aqua-cloud.io/requirements-impact-analysis/), 14 Apr 2026).
  - First define the change and its trigger (a stakeholder request, a failed test, a regulation). Then find the affected requirements. Then list the tests to add, change or retire.
  - Adopt (US-20): "What to Check".
- **Where changes come from.** Mohammad et al., [MDPI Informatics 11(1):12](https://www.mdpi.com/2227-9709/11/1/12) (2024, n=12 interviews).
  - Six causes. Poor communication, including missing details, came up in 10 of 12 interviews.
  - McGee & Greer (2009, old) was seen as an abstract only.

**C. The readers (programmers, testers, BAs)**
- **Atlassian State of DevEx 2025** ([blog](https://www.atlassian.com/blog/developer/developer-experience-report-2025), 9 Jul 2025, n=3,500).
  - 50% of developers lose 10+ hours a week to friction outside coding. Finding information is a top time-waster.
  - Adopt (US-20): put the change in the ticket they already work in.
- **Stack Overflow Developer Survey 2024** ([link](https://survey.stackoverflow.co/2024/professional-developers), n≈65k).
  - 61% spend more than 30 minutes a day searching for answers. 30% say knowledge silos hurt them.
  - Adopt (US-14): post on every affected ticket, including the unlinked ones.
- **Etezadi et al., ProReFiCIA** ([arXiv 2511.00262](https://arxiv.org/abs/2511.00262), Oct 2025, revised Sep 2026; one industrial dataset).
  - An LLM found 85.7% of affected requirements (95.8% with domain knowledge). People reviewed about 3% of all requirements.
  - Adopt (US-09): "Suggested by the App", never "all found".
- **GitHub Docs, "Helping others review your changes"** ([link](https://docs.github.com/en/pull-requests/concepts/helping-others-review-your-changes), current).
  - Say what changed, why, and where to look. The author edits the AI summary before sharing it.
  - Adopt (US-08, US-10).
- **NN/g:** Inverted pyramid (2018, old) and push notification mistakes (2018, old).
  - Put the main point first. Bursts of irrelevant notifications get switched off.
  - Adopt (US-12, US-20): one comment, the assignee by default.
- **NaPiRE** (2016, n=228 companies, old) and Madampe et al. (2022, n=40 and 201, old, abstract only).
  - Communication flaws and moving targets are top problems in requirements work. Requirement changes are emotionally hard for teams.
  - Adapt (US-11): a neutral "why" line.

**D. Change-review screens in other products**
- **Figma Dev Mode** (help articles 15023193382935 and 26781702258583; screenshot seen). This is the closest analog.
  - A "Ready for dev" design that is edited gets a **Changed** state automatically. The designer clicks "Done with changes" and can add an optional reason that goes into the notification. Compare tags each layer Edited / Added / Deleted, with old and new properties.
  - Adopt (US-08, US-09, US-11).
  - Avoid (US-12): notifying everyone who opened the file.
- **Confluence compare** (2026).
  - A redline in the page, with an AI summary at the side. Users miss changes below the fold.
  - Adapt (US-09): lead with the summary, keep the redline as proof.
- **Google Docs** "Find what's changed" (undated). Gemini "Catch me up" (3 Jun 2025, snippet only).
  - Avoid (US-20): a summary that only the person opening the file sees. Programmers don't open the BA's page.
- **Notion page history** (undated).
  - It admits it may not capture every change.
  - Adopt: be honest about limits.
- **GitHub pull request review** (current).
  - A "Viewed" tick per file, with a count. The tick clears if the file changes again. One final dialog: Comment / Approve / Request changes.
  - Adopt (US-10, US-14, US-15).
- **Linear project updates** (current).
  - Status first, then text. The AI drafts from the changes and a person edits it before posting.
  - Adopt (US-08, US-10).

### Round 3: how a CRUD matrix is drawn and used (2026-11-19, after Laras asked "is the CRUD matrix really like that?")

One research agent, Chrome only. Most common layout: **functions as rows × data (entities) as columns, C/R/U/D letters in the cells**. 6 of 8 sources use it:
- [Smart Gecko](https://www.smartgecko.academy/en/tools/techniques-toolbox/crud-matrix/), 2026;
- [TMAP](https://www.tmap.net/wiki/crud/), undated;
- [Visual Paradigm](https://circle.visual-paradigm.com/steps-wizards/develop-crud-chart-dfd/), undated;
- [Appeon](https://community.appeon.com/codeexchange/powerbuilder/444-from-code-to-clarity-a-visual-crud-matrix-in-powerbuilder), 2026;
- [karasu](https://github.com/kompiro/karasu/issues/1062), 2026;
- [UAM](https://www.unified-am.com/UAM/UAM/guidances/guidelines/uam_crud-matrix_F56BDB11.html), 2025.

Other layouts:
- **Our first layout (data as rows) is the rare transposed one.** Only Wiegers uses it (old, unverified).
- **Laras's layout (one row per function, Create / Read / Update / Delete columns, data names in the cells) appears in 2 sources**, mostly for role permissions. [Passionate BA](https://passionateba.pro/crud-matrix/) (Apr 2023) calls it readable for one row but less usable as the main grid.

Granularity:
- Entity columns (Customer, Order) are the default.
- Field level (Phone number) is used when a change or access question needs it: Appeon lets the user choose, and Jukic proposes an extension.

Uses:
- **Reading one entity's column** gives the functions to re-analyse and retest after a change. This is our Find step.
- **The completeness check:** every entity needs a C, R, U and D. Several Cs means asking which one is the master. An empty row means a function that touches no data.
- **Showing gaps:** colour the failing column, and list the findings below the grid.
- **Life-cycle tests:** C, then each U, then D, with an R after each (TMAP).

Readability:
- Letters always in C, R, U, D order.
- A colour per action.
- Filters, and hiding empty rows.

### Round 1 (P3c, 2026-11-19, quick, before the samples)

**Confluence page history** · [docs](https://support.atlassian.com/confluence-cloud/docs/use-confluence-for-technical-documentation/) (the compare-versions page itself wasn't reached)
- Adopt (US-09): history rows show when, who and the update comment. Our before → after header uses the same three facts.
- Adapt (US-08): Confluence makes you pick two versions. Ours opens with the right pair already chosen.
- Avoid (US-10): history is view-only. Our list must be editable.

**GitHub pull request review** · [docs](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request) (text only)
- Adopt (US-14, US-15): one summary, three choices, one strongest button.
- Adopt (US-10): drafts stay private until submitted, plus a "Viewed" tick per item ("I checked this function").
- Avoid (US-15): "Request changes" is only advice. Our "Wait" and "Not a Change" must clearly do something.
- Adapt (US-11): "who asked and why" goes at the top, not in a sidebar.

**Jama Connect suspect links** · help pages not reached (redirect, bot check); from a search summary only
- Adopt (US-09): Jama flags only directly linked items. Our "Found by the App" flag fills exactly that gap.
- Adapt (US-10): remove per row (bulk remove isn't needed for 3 rows).
- Avoid (US-12): Jama's flags only warn. Ours lists who will be told.
- None of the three shows "what the matrix will learn" (US-13): that panel is new.

## 6. P3 samples (S-04 Review, no design reference)

All in UI Kit, so fonts and colours are Atlassian's. The directions differ in layout and wording. One app page with seven tabs ("01 Comment First" … "07 Research Mix"): Engineering Support space → Space apps → "Mise en Place (Development)". Mock draft served by the resolver `getSampleDraft` (`src/sample-draft.ts`). Samples 05–07 each start with an "Idea from:" line naming their sources.

| Sample | Idea | Aesthetic risk | Code |
| --- | --- | --- | --- |
| 01 The Comment First | Opens on exactly what each ticket will get; the BA edits the "For This Ticket" line in place | The matrix stays in the background | `src/frontend/samples/Sample01.tsx` |
| 02 The Matrix Column | The changed data's matrix column is the centre: C/R/U letters, "Linked" vs "Found by the App", a "Checked" tick per row | A table as the hero | `src/frontend/samples/Sample02.tsx` |
| 03 The Change Request | A top-to-bottom change-control form: What Changed, Why, What It Touches, Who's Told, What the Matrix Learns, Your Decision | May feel formal and long | `src/frontend/samples/Sample03.tsx` |
| 04 The Change Detail (Laras's order, 2026-11-19) | 1. What Changed: function + data, then a detail table (What / Before / After: Required, Format, Error message). 2. Functions Affected: the 02 matrix table. 3. Who Asked (Optional): Client Request / Missed in Requirements / Other + a note. 4. Who Is Told + What the Matrix Will Learn. Then the decision | Longer page; the detail table needs the page to have field attributes | `src/frontend/samples/Sample04.tsx` |

| 05 Summary and Proof (research) | A tag ("Stricter Rule") and one sentence first; then one line per change with Changed/Added tags and a struck-through old value; "Show the Change on the Page" opens the edited row as proof; a short affected list; Why (Optional) | Prose first: depends on a good one-sentence summary | `src/frontend/samples/Sample05.tsx` |
| 06 Checklist (research) | A progress bar ("1 of 3 Functions Checked"); one card per function with "What it may mean" and "What to check"; ticking folds the card; Remove asks for an optional reason; "Finish Review" opens one window with Where It Came From, Note, Who Is Told and the three buttons | Hides the decision behind a window; the most clicks | `src/frontend/samples/Sample06.tsx` |
| 07 Research Mix (research, recommended) | Laras's order plus the research items: 1. What Changed (headline, a detail table with Changed/Added tags, proof one click away). 2. Functions Affected (suggested; meaning + "Check:" line; Checked + Remove). 3. Why (Optional): six sources + note. 4. Who Is Informed: assignees ticked, watchers not. 5. The Jira Comment: preview per ticket in the readers' order. What the Matrix Will Learn folded at the end | The longest page | `src/frontend/samples/Sample07.tsx` |

Laras's feedback (2026-11-19): as a reader, first "what changed in which function", in detail; then the affected functions. Who asked is optional: it can be the client, or the team missed it in requirement gathering. 02 is fine as a base; 04 builds that order. Sample 04 checked in Chrome the same day: renders, radio choice works.

Then Laras asked for research and more samples, so the app works for others and not only her habits. The research (§5, round 2) agrees with her order, and adds: Changed/Added tags, "What to Check", six sources, the assignee-only @mention, and the comment order. That gave Samples 05–07.

Checked in Chrome on 2026-11-19 (desktop width):
- 05: renders, the proof toggle works.
- 06: ticking folds the card and moves the bar; Remove with a typed reason keeps the full reason; the Finish Review window opens; picking "Missed in Requirements" works; Post shows "Posted on 2 Tickets".
- 07: renders; the source and note show up live in the comment preview ("Why: Missed in Requirements. Found while testing the form"); ticking Sari adds "@Sari Wijaya"; removing PROJ-21 removes Bayu from Who Is Informed and switches the preview to PROJ-12.

Two fixes came out of the check:
- UI Kit text boxes with `value` lost letters when typing fast: only "s" was left of a whole sentence. All text boxes now use `defaultValue`, plus a `key` that changes on "Start the Sample Again".
- "Who Is Told" now drops a person once all their tickets are removed (`stillTold` in `shared.tsx`).

Shared: the three buttons ("Not a Change", "Wait", "Post on 3 Tickets", the count follows removed tickets) and a result message after each (mock, posts nothing). Checked in Chrome at desktop width on 2026-11-19: all three render; Post shows "Posted on 3 Tickets". Not checked at 375px: the real Review is a Confluence window, checked at P4.

## 6b. P4 prototype (2026-11-19, started after G3)

*This section is the build log of the prototype, oldest first. For what the app is today, see §2 and §3 (updated 21 Nov, 3.84.0) and PROGRESS.md.*

The samples are gone; the picked direction (Sample 07) is now the real Review. All screens live where the app will live: the app page and the item under the page title.

**Tokens:** UI Kit only, so Atlassian's own fonts, colours and spacing tokens (`space.*`, `color.*`, `radius.medium`). No custom fonts or colours.

**Image list:** none needed. Every screen is text, tables, tags (lozenges) and Atlassian's own icons. Nothing to generate or ask for.

**Code**
- `src/frontend/space.tsx`: S-05.
- `src/frontend/window.tsx`: the S-01 window, shared by `byline.tsx` (item under the title) and `banner.tsx` (the "Mark as Ready" strip).
- `src/frontend/learn.tsx`: S-02 and S-03.
- `src/frontend/review.tsx`: S-04 and S-06.
- `src/frontend/ui.tsx`: shared parts.
- `src/comment.ts`: the Jira comment as ADF (Atlassian Document Format), shared by the preview and, in P6, the real post.
- Mock data comes through resolvers (`src/resolvers/index.ts`, `src/mock.ts`). State lives in Forge storage (`src/store.ts`).
- The manifest adds `confluence:contentBylineItem` (title from a dynamic-properties function, opens a modal window), plus the scopes `storage:app` and `read:page:confluence`.

**Components used**
- Buttons: one primary per screen.
- Tags: Changed/Added, C/R/U/D, Linked / Found by the App, page state.
- Tables (DynamicTable).
- Select, Checkbox, Textfield.
- Section messages for success, warning, error and info.
- Spinner, progress bar, and Atlassian's document renderer (AdfRenderer) for the Jira comment.

**Screens and states built** (✓ = clicked through in Chrome on 2026-11-19)

| Screen | States |
| --- | --- |
| S-01 under the title | Writing ✓ · Ready, Watching for Changes ✓ · 1 Change to Review ✓ · AI Budget Used Up · Something Went Wrong. Opens a modal window (`viewportContainer: modal`, large): the small pop-up was too narrow |
| S-02 Ready Check | Default ✓ · can't edit (read-only note) |
| S-03 Learned | Reading with time ✓ · learned ✓ (letters editable, rows removable) · same-data question ✓ · CRUD check ✓ · no linked ticket → pick one ✓ (Save waits for it) · AI error with Try Again · nothing found with tips · budget used up · saved ✓ |
| S-04 Review | Draft ✓ · ~~wording fix only (suggests Not a Change)~~ removed 20 Nov: every edit uses the same format · posting ✓ · posted with the comment shown ✓ · posted on 2 of 3 with Try Again · closed · kept for later · budget held · check failed with Try Again |
| S-05 App page | Empty ✓ · loading sample data ✓ · loaded ✓ · already there · empty matrix ✓ · filled matrix with CRUD check ✓ · budget used up note |
| S-06 Jira comment | Preview per ticket and after posting ✓, in the readers' order |

**Prototype only**
- A grey "Prototype Controls" box on the app page has switches for the rare states (can't edit, budget used up, AI fails, nothing found, no ticket, a post fails). It also has "Pretend an Edit", "Pretend a Wording Fix", "Back to Writing" and "Reset Everything". It is removed in P6.
- Any page can play a sample doc. A page whose title names a sample function plays it; any other page plays the next one not yet taken (Send reminder SMS, Edit patient profile, Register patient, Book appointment, Cancel appointment).

**Clinic update (2026-11-19, app 3.5.0):**
- The mock data is now the Clinic Booking example (docs/EXAMPLE-PROJECT.md).
- The matrix is redrawn the common way: functions as rows, tables (Patient, Appointment) as columns, plus a "No Function Does Yet" row. A second tab, "By Function", lists the fields under Creates / Reads / Updates / Deletes, which is Laras's layout.
- The CRUD check now shows sentences: "Nothing deletes a Patient yet." / "Nothing deletes an Appointment yet."
- In What the App Learned, each field can carry several letters (a multi-select).
- Records saved in the old shape count as not learned.
- Clicked through in the CLINIC space: all 5 pages learned, both matrix views, and the Review on Register patient (version 1 → 2, CLINIC-1/2/4).
- Note: Cancel appointment shows R U on Appointment, because its rule reads the date and time.

**G4 feedback (2026-11-19, app 3.6.0, Laras):** the app page shows everything the app gives, named the common BA way, and says plainly when not enough is learned yet.
- "The Matrix" is now **What the App Has Learned**, with five tabs: **CRUD Matrix** (the common layout only: functions × tables, plus "No Function Does Yet"), **Function List** (ID = ticket key, linked; function linked to its page; what it does; state), **Traceability** (page, ready version, Jira ticket, people on it, changes posted; test cases not traced), **CRUD Check**, **Change Log** (when, doc and versions, what changed, why, decision and who decided, tickets told).
- Each tab has its own empty state; a note says when some docs aren't learned yet.
- "By Data" / "By Function" are gone; the field-level view went with "By Function". "Docs the App Knows" moved into the Function List's State column.
- The change log is saved on Post and on Not a Change (Forge storage). Clicked through in Chrome: all five tabs; the Change Log only in its empty state.

**G4 feedback 2 (2026-11-19, app 3.7.0, after research round 4; Laras: "Yes, all three"):**
- New **Data Dictionary** tab (second): table, field, the other names the docs use ("patient mobile"), and each function using it with its letters. It brings back the field level.
- **Function List** adds Owner (who marked the doc ready; mock: Maya Lestari) and a "Page History" link (Confluence's version history, `/wiki/spaces/<key>/history/<id>`).
- **Traceability** shows "No Jira Ticket" and a warning when a learned function has no ticket. Learn can't save without a ticket, so it only happens when a ticket goes missing later; the prototype shows it with the "The doc has no linked Jira ticket" switch (on Cancel appointment).
- Checked in Chrome: all three, plus the history link opening the right page.

**G4 feedback 3 (2026-11-19, app 3.8.0, Laras: "i think should be table right?"):** the CRUD Check is a table: one row per table, columns Create / Read / Update / Delete with the functions that do each, and a red "Missing" tag plus "Needs Clarification" for a gap (Laras's word; first draft said "Ask the client", but the app can't know who to ask). Below it, "Worth a Look" lists the two other checks from research round 3: several functions creating the same table (which is the main one?) and a function that uses no data (maybe misread). Neither happens in the clinic example. Checked in Chrome.

**G4 feedback 4 (2026-11-19, Laras: "i just want it to be handled properly without saying that we're going to provide everything"):** the page says what it knows comes only from the docs.
- The top line now reads "Built from what your docs say: if a doc doesn't say it, it isn't here."
- Only 3 tabs depend on how complete the docs are (CRUD Matrix, Data Dictionary, CRUD Check). Function List, Traceability and Change Log come from Confluence, Jira and the BA's clicks.
- A doc that names its tables but not its fields: the Data Dictionary row shows "Not in the doc." (since the prototype; same words everywhere). A missing purpose shows "Not in the doc." in the Function List. An info note listing the thin docs by name was tried and removed (Laras: with many docs, a list like that is wrong; the rows already show it).
- Prototype switch "Some docs are thin (Book appointment names no fields)" shows it. Checked in Chrome; the switch was left on for Laras.
- P5 must cover the real Learn for this "tables only" case (Find then matches by table, which may flag extra functions; the BA removes them in the Review).

**G4 feedback 5 (2026-11-19, Laras asked "is what we show correct?"; words approved before deploy):**
- Function List = what each function is (ID, Function, What It Does, Owner, State). Traceability = what it's linked to (Requirement Page, Ready Version, Page History, Jira Ticket, People on the Ticket, Changes Posted). No more repeated columns.
- One "Search" box above the tabs (hint: "A function, table or field, for example phone") filters every tab; a function matches by its name or by any table, field or other name it uses. No match: `Nothing here matches "…".` Every table shows 20 rows per page.
- Sample Data sits at the top only until a doc is learned; then it moves to the bottom.
- New rule (Laras): every new or changed sentence in the app is shown to Laras before it is deployed.
- Open: "Worth a Look" in the CRUD Check lists function names and could grow on big projects; kept because it lists only real problems.
- Checked in Chrome: "phone" on CRUD Matrix, Data Dictionary and Traceability; "xyz" shows the no-match line.

**G4 feedback 6 — REMOVED 2026-11-20** (Laras: "i want what you did previously GONE"; she had asked for a clear "make the doc ready" button, not icons). Kept here only as history. **G4 feedback 6 (2026-11-19, Laras: "it doesnt look like something that i could click"):** the item under the page title now has an icon per state, like its neighbours "Listen" and "Add a reaction": grey empty circle (Writing), green tick (Ready, Watching for Changes), orange "!" (1 Change to Review), red "!" (AI Budget Used Up, Something Went Wrong). The icons are drawn inline as data:image SVGs returned by the dynamic-properties function; Forge's docs (9 Oct 2026) allow data:image icons there without extra permissions. No words changed. Checked in Chrome on Send reminder SMS (green) and Register patient (orange); Writing and red not seen live. This answers design-critic finding (7), "the item can't be a coloured tag", with a coloured icon instead.

**G4 feedback 7 — REMOVED 2026-11-20** (same reason: the review strip and "Mark as Ready" wording weren't what Laras asked for; "Writing" is back, `banner.tsx` deleted). Kept here only as history. **G4 feedback 7 (2026-11-19, Laras: "now it looks like a status, we cannot add the button somewhere?"; "Yes, build both"):** Forge allows 4 places on a page (docs read 19 Nov): the ••• menu (`confluence:contentAction`, hidden), a page banner (`confluence:pageBanner`, the only one with real buttons), the byline (status), a macro in the body (manual per doc). Chosen:
- The byline stays the status. Before a doc is ready it now says **"Mark as Ready"** instead of "Writing", so it reads like an action.
- New **page banner** (`src/frontend/banner.tsx`), only when a ready doc has a change to review and the viewer can edit: "Someone edited this ready doc. Nobody is told until you review it." with **Not Now** and **Review the Change**. The button opens the same Review in a window; closing it reloads the page so the byline updates. On every other page the banner closes itself (Atlassian: banners sparingly, closable). It reads the page state read-only (`peekPage`), so it never adds pages the app doesn't know.
- Not a banner for "mark as ready": it would show on every unready page of the whole site.
- Checked in Chrome: banner on Register patient, Review opens from it, no banner on Send reminder SMS or the space home. "Mark as Ready" not seen live (all clinic pages are learned).

**G4 feedback 8 (2026-11-20, Laras: "aku gak tau itu tu button atau bukan, and how i make the doc ready"; picture approved: "Yes, build it"):** a page banner (`confluence:pageBanner`, `src/frontend/banner.tsx`) on docs that aren't ready: "This doc isn't marked ready yet." with one real button, **Mark as Ready**, and the "×" Atlassian requires. The button opens the same "Is This Doc Ready?" step; after it closes the page reloads, so the strip disappears and the line under the title shows the new state. It checks the state read-only (`peekState`), so opening a page creates nothing. Hidden for people who can't edit (prototype switch). Known: it shows on every page that isn't marked ready, in every space (Laras was told before building). Checked in Chrome end to end on Cancel appointment (Back to Writing → strip → Mark as Ready → Yes, Read It → Save → strip gone, "Ready, Watching for Changes").

**Not prototyped**
- S-07 Rovo agent: it is Rovo's own chat, and its instructions are written in P6.
- Load Sample Data shows its states but creates no pages or tickets yet (P6).
- 375px: Confluence's own layout decides the width of the app page and the window; checked by the design critic (§7).

## 7. Review log

| Date | What | Result |
| --- | --- | --- |
| 2026-11-19 | P2 draft (stories, screens, page flow) | Waiting for Laras at G2 |
| 2026-11-19 | G2 questions | Laras accepted proposals 1, 2, 3 and 5; 4 waits for P5. Mermaid only, no FigJam board (Laras agreed) |
| 2026-11-19 | P3 samples 01–04 | Laras: read the change first, in detail, then the affected functions; who asked is optional → Sample 04 |
| 2026-11-19 | P3 research round 2 (4 agents) + Samples 05–07 | Research agrees with Laras's order and adds items (§5). Samples 05–07 checked in Chrome; 2 bugs fixed (§6). Waiting for Laras at G3 |
| 2026-11-19 | G3 | Passed: Sample 07 Research Mix (Laras) |
| 2026-11-19 | P4b design critic (fresh subagent, Chrome, 1366px) | **Fail, close.** Swap test passed: no slop. 12 findings. Fixed and rechecked once (app 3.3.0): letter colours per C/R/U/D and "—" for empty cells; the CRUD check names the gap plus a count; the Ready Check shows the budget warning before asking; the partial post lists each ticket and shows the failed ticket's comment; buttons sit on the right with the primary last; "Wait" renamed "Decide Later"; the comments are open with the first ticket; the reading, posting and loading states use a progress bar; the "Checked" column is now "Your Check"; the AI-error copy was fixed. **Open:** (1) ~~demo pages don't match the sample docs~~ fixed: the 5 Clinic Booking pages exist; (2) Post sits at the end of a long scroll: UI Kit can't add a fixed footer to this window, so the comments are open instead; (6) the window title "Mise en Place" plus a screen heading: the title comes from Forge; (7) the item under the title can't be a coloured tag: Forge allows only a title, icon and tooltip; (12) links in success messages: P6, when the tickets are real. Not checked: narrow width (the window didn't resize) |
| 2026-11-20 | P4b design critic, round 2 (fresh subagent, Chrome, better-interface), after Laras flagged the strip's windows | **Fail.** Swap test passed narrowly. Confirmed Laras's 4 complaints: the strip window has no header or ×, the reading state looks stuck, "What the App Learned" doesn't say where "patient mobile" comes from, and the Ready window hides purpose and rules. Also found: the mock Review shows Register patient's change on any page; reopening after "Posted on 2 of 3" shows the full Review again; red "Missing" contradicts "a question, not an error"; state names worded two ways; Post sits ~5 screens down; the comment footer says "checked by" before any check; the search gives no count. Fixed in app 3.24.0 (Laras: "just fix it"): the strip's window has the same "Mise en Place" header and × as the byline's; the promise is the bold line; reading shows a spinner at a steady height; the same-data question sits at the top and names its source doc; "change what it does" replaces "change a letter"; the Ready window adds Purpose and Rules; gaps are yellow, not red; one name "Ready, Watching for Changes"; the comment footer says "posted by". Checked in Chrome. Left for P5/P6 (the Review is tested with the AI): mock Review per page, reopen after a partial post, Post far down, search count |
| 2026-11-20 | Two windows for one step (Laras: "this two doing the same thing right?") | One shared window, `src/frontend/window.tsx`, used by the item under the title and the strip (3.33.0). Same header, text and 26px gap under the buttons, checked in Chrome |
| 2026-11-20 | Duplicate code in the windows (Laras: "same message, but it's different code"; workflow rule 25) | One `Notice` (message + Close + optional Try Again) replaces 9 hand-built message steps in window, learn and review; one `Buttons` row for every window; `FieldCell` and `Letters` shared by the Learn, Ready and app-page tables. A lone Close is now always the primary button. Words unchanged except the Ready window's field line now ends "in this doc", like Learn's. Shared list in AGENTS.md. App 3.34.0, lint clean |
| 2026-11-20 | P4b design critic, round 3 (fresh subagent, Chrome, better-interface, 1366px; 375px not reachable: Chrome wouldn't resize) | **Fail (block)** on truth and bugs, not slop. Swap test passed. Fixed in 3.35.0 without new words, each checked in Chrome: posting that throws or times out now shows the partial view with Try Again instead of hanging; a partial post is saved, so reopening shows "Posted on 2 of 3" and offers only the failed ticket (no double post); every Close in the page window reloads the page, so the strip and the item under the title agree; the strip's × is an icon named "Close"; body headings are medium (below the window title); the partial view's buttons come before the comment preview; the posting state keeps its height; the false line "You can close this window: the result waits under the page title." was removed; existing sample pages count as loaded, so the app page shows the short "Sample Data Is in This Space" note. **Waiting for Laras (new words):** one wording per repeated message (budget, "nobody is told", failed check, empty values, can't edit), checkbox names per ticket, Review subtitle for a wording fix, recovery hints in errors, a strip for "1 change to review". **Left for P5/P6 (mock data):** the same Register patient draft on every page, Changes Posted counts, unlearned functions suggested, "posted by" the editor, fixed "19 Nov" in the held message |
| 2026-11-20 | Wording proposal (Laras: "yes to all") + ponytail on the whole code (Laras: "your whole code need to use ponytail") | App 3.36.0. Words: one AI-budget text on the app page, the ask step and the held edit; "Nobody is told until you post it." everywhere, Review subtitle "Nobody is told until you decide."; "Couldn't Check the Edit" under the title and in the window; empty values are "—", doc gaps "Not in the doc."; can't-edit heading "Only Editors Can Change This" + state tag; "Checked CLINIC-1" / "Remove CLINIC-1"; "Read Again" on No Functions Found. Code: state names in one place (`stateText`, types.ts) for the title and the tag; one `panel()` for the six app-page tabs; one `link()` for page, history and ticket links; one `withPurpose()`; `SpaceView.pages` dropped (the controls use `functions`); unused imports and the dead `findings()` removed. Checked in Chrome: all six tabs, No Functions Found → Read Again, budget used up (app page and held edit), Couldn't Check the Edit, Review labels, can't edit. Not done: the strip for "1 change to review" (not asked) |
| 2026-11-20 | Strip showed on the app page (Laras) | Fixed in app 3.22.0: the strip shows only when the content type is "page" (the app page sends type "space"). Checked in Chrome on the app page, a writing page, a ready page and the space home |
| 2026-11-20 | G4 feedback 8 (Laras: "Yes, build it") | "Mark as Ready" strip with one real button on docs that aren't ready. G4 still open |
| 2026-11-20 | G4: feedback 6 and 7 removed (Laras: "i want what you did previously GONE") | Icons, review strip and "Mark as Ready" wording taken out; checked in Chrome. Open: a clear "Mark as Ready" button (Laras's ask), solution shown as a picture first |
| 2026-11-19 | G4 feedback 7 (Laras: "Yes, build both") | Page banner with "Review the Change" only for a change to review; "Mark as Ready" instead of "Writing" under the title. G4 still open |
| 2026-11-19 | G4 feedback 6 (Laras) | A state icon on the item under the page title, so it looks clickable. G4 still open |
| 2026-11-19 | G4 feedback 5 (Laras: "Yes, deploy") | Function List vs Traceability split, one search box for all tabs, 20 rows per page, Sample Data moves down after the first doc. G4 still open |
| 2026-11-19 | G4 feedback 4 (Laras) | Honest about thin docs: new top line, "Not described in the doc", "Not in the doc.", thin-docs switch. G4 still open |
| 2026-11-19 | G4 feedback 3 (Laras) | CRUD Check as a table, plus the master and no-data checks. Done in app 3.8.0 (§6b). G4 still open |
| 2026-11-19 | Research round 4 + G4 feedback 2 (Laras: "Yes, all three") | Data Dictionary tab, Owner and Page History in the Function List, "No Jira Ticket" warning. Done in app 3.7.0 (§6b). G4 still open |
| 2026-11-19 | G4 click-through, app page (Laras) | Feedback: show every BA document the app gives, with "not learned yet" states. Done in app 3.6.0 (§6b, G4 feedback). G4 still open |
| 2026-11-21 | G4 | **Passed.** Laras reviewed every screen (prototype 3.84.0, commit e8d3b3b) and started P5 ("we are in P5 right? do it") |
| 2026-12-02 | Back to P4 for V17 rule 27 (chat mise-P4-01) | Every value on every screen is a `{placeholder}`, real site values included; numbered where the shape needs them apart. One hint with a made-up example reworded ("What led to this change"). better-writing: no findings. App 3.87.0 |
| 2026-12-02 | G4 (again) | **Passed.** Laras: "i think everything is already ok", move to P5 to check the plan is up to date |
