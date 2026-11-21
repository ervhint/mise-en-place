# AGENTS.md

**Mise en Place**: Codegeist 2026 entry (Atlassian Forge hackathon on Devpost). Solo: Laras.
Deadline: Wed 23 Dec 2026, 03:00 WIB (Tue 22 Dec, 12:00 PST). Aim to submit Mon 21 Dec.

## Read first

- Workflow: `HACKATHON-WORKFLOW-V14.md` (gitignored; V14 since 20 Nov).
- Brief: `internal/codegeist-2026.md`. Where the two disagree on stack, deploy or testing, **brief §10 wins**.
- The idea: `internal/codegeist-2026-final-idea.md`, and the logic of every step: `internal/codegeist-2026-logic.md`.
- Progress: `PROGRESS.md`. Plan, units and decisions log: `docs/PLAN.md`. Test plan: `docs/TESTS.md`.

## Stack (brief §10)

- Forge app: `manifest.yml` + UI Kit (`@forge/react`) + TypeScript. Custom UI only where UI Kit can't do it.
- Backend: Forge resolvers. The screen only calls `invoke()`. Secrets only in `forge variables --encrypt`.
- Storage: Forge storage (KVS / Custom Entity Store / Forge SQL). No Supabase.
- AI: Forge LLM (`@forge/llm`), on a queue, with a per-site budget cap. Rovo agent (`rovo:agent`) for "ask it first".
- No localhost and no `forge tunnel`. Each change: `forge deploy` (development) → check on the developer site.
- Tests: Vitest with `@forge/api` / `@forge/bridge` mocked, plus `forge lint`.

## Product rules (every chat, every unit)

- **One space is one project (US-25).** Everything in Mise en Place belongs to its space: the docs, what the app learned (matrix, dictionary, function list, traceability, CRUD Check), the questions, the change log, the sample data, and what the AI reads and finds. Another project never mixes in or gets flagged by a change. Only the AI budget is per site. The setup instructions (README, P7) must say: "Use one Confluence space per project." (DESIGN §5, round 10; test T-P7.7.)
- **AI budget cap per site, per month (a Forge variable per environment):** $15 on the developer site (development), $3 on each judge's site (production). It shows in the app page's top line: "AI used on this site this month: $x of $y".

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
- Type check: `npx tsc -p . --noEmit` (`tsconfig.json` must not set `noEmit`: Forge's bundler needs output).
- Lint: `forge lint`.
- Deploy: `forge deploy --non-interactive -e development`.
- Install (done once): `forge install --non-interactive --site one-atlas-omwr.atlassian.net --product confluence -e development`. The first try failed with an unexpected error; the second worked.
- Forge's own AI guidance from the template (UI Kit component list, no `<div>`, `DynamicTable` not `Table`): `internal/forge-template-AGENTS.md`.

## Rules (copied from the workflow)

- **Rule 19:** use Claude in Chrome for all browser work: research, reading pages, checking the app on the site, screenshots, testing. Never the built-in browser pane or Playwright. During research only look: never sign in, submit forms or change anything. If Chrome isn't connected, say so and ask before using anything else.
- **Rule 24:** write every answer to the user simply. Answer first, then only the details needed. Short sentences, everyday words, one idea per sentence. Explain a technical term the first time. Keep file names, commands and code exact. When explaining a fix, a plan or a choice: what's wrong, then what you'll change, then a small example of the result (e.g. the new lines as they will look). Name things plainly, not "that table". If Laras doesn't understand, explain again in simpler words, not the same ones.
- **Rule 23:** UI labels in Title Case; sentences in sentence case. Written in the text, not with CSS.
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
| `LinkButton` | ui.tsx | A button that looks like a link, for "just look" actions (See What It Learned, See in Data Dictionary) |
| `buildComment` | `src/comment.ts` | The Jira comment (ADF), shared by the preview and the real post |
- Laras's past-company habits ("Ready for build", one tester, Excel specs) are for the story and the demo only. Never app settings or examples in the app. The app must work for any company.
