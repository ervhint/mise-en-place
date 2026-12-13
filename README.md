<p align="center"><img src="docs/brand/logo-128.png" alt="Mise en Place logo" width="96" height="96"></p>

# Mise en Place

**Requirements are the heart of the project. Usually, one person holds them together. But what if that person is busy? Mise en Place is like a second analyst who knows the project, so nothing lives only in someone's head.**

An Atlassian Forge app for Confluence and Jira. Built for Codegeist 2026 (Apps for Software Teams).

**[Install Mise en Place](https://developer.atlassian.com/console/install/69aa4cf1-a004-42d8-a189-364a12496433?signature=AYABeMjhAeofbegUJyBPCs5OjWYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBBKB3gVOzk3KP4YLEGWG81AAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDEgO79FI6d3sfJgxuAIBEIA7xbt1QFZQ5Z6i9UlROiNXkAzh%2Bw9LSNmaFrakhg8iJAVE2Nhm1NxPpz8TN2Zn5Itnmg99vSeXPNn6tLsAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGJ%2BqfTaIGyvxitdTsej%2Bp1AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMqzrFM7uw4nk7iKWXAgEQgDufFjLRWbEV1f09vh3KntRGS%2F8UG56bj2oLyEn1RKickZCNz%2B4uf%2Bo10IiQ9w%2Bv1ljvLIK55QJt8A7YaAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWa%2BXAyAGy1URrLn3mOPBEwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwYnHAsXcUVjxIV3P4CARCAO1KrYUiWZCtCS4nTCD3Sd3jx14X%2FdVrnY8omeL0tZ8Fs8sMtvCVc86nywpDVWXY5hFiuwiosrrNNrWleAgAAAAAMAAAQAAAAAAAAAAAAAAAAABCokd2ubm71TcsvxIh7Vu3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK6MLl1ZwvQNF4Vzy9Ly%2BAivVy5CPY0KxI2gdd%2FPpoJuNTmuPgyU1%2BPpuIm1Qb2uVwGV%2BXt4kFx3WYIqUrkMg0JFkY%3D&product=confluence&product=jira)** · [How to try it](#how-to-try-it)

**Demo video (4 min):** https://youtu.be/qB-0xY6RX18

---

## The problem

Requirements are the heart of the project. On most teams, one person holds them together: the analyst. They write the specs, keep track of every requirement, and remember how it all fits: which feature saves a field, which one edits it, which one reads it later.

So when a requirement changes, everyone comes to the analyst. Developers ask what it means for their part. Testers ask if the flow has changed. Nobody else knows where to look.

Then the analyst is busy, on leave, or gone. The change reaches one team, and another finds out when something breaks.

## What Mise en Place does

**An example.** A school plans outings. The client wants one change in *Plan an Outing*: the headcount should count the teachers and parent volunteers too, not only the students. So the analyst updates the doc.

About a minute later, Mise en Place shows what this change affects: **12 functions in 11 other docs.**

- **Book bus**, in *Arrange the Bus*. Its doc says the seats needed are the group size, plus the teachers. But the group size is the headcount, and the headcount now includes the teachers. So every teacher gets two seats, and the bus is booked too big.
- **Calculate fee**, in *Fees and Subsidy*. The price is divided by the group size, which now includes the adults. So every student pays too little.
- …and 10 more, each with what it means for that function and what to check.

It also shows which docs still say the old rule, and how to fix them.

The analyst checks the list, removes or adds a function, writes why it changed, and clicks **Post to Jira Tickets**. Each ticket gets one short comment: what changed, what it means for this ticket, and what to check. Its people are @mentioned. They hear about it today, not when the bus arrives.

Nobody had to remember that *Book bus* counts on the headcount. Mise en Place did.

## How it knows

Mise en Place learns the project the way an analyst would, doc by doc.

1. **You mark a doc as ready.** The AI reads it and writes down each function, its Jira tickets, and what it **c**reates, **r**eads, **u**pdates or **d**eletes, field by field. You check what it learned and save it.
2. **Each ready doc adds to one picture of the project:** which function uses which field, under whatever name each doc gives it. "Group size" in one doc is "headcount" in another. Analysts call this picture a CRUD matrix. Mise en Place builds it from plain docs, in any layout. PRDs work too.
3. **When a ready doc is edited, the app notices.** The AI compares the two versions. Then the app finds every function, in every doc, that uses what changed, under any of its names.
4. **You decide.** Nothing reaches Jira until the analyst reviews the change. You can remove a function, add a "maybe", write the why, or tell nobody.
5. **The picture updates.** After your decision, the app learns the new version, so the next change starts from the truth.

Along the way, the AI asks questions like an analyst would, such as "If the number of pax changes after the bus is booked, is the booking changed or sent again?" You answer them in the app, or mark them for the client.

## One level deeper

Most tools check a requirement doc against its own tickets. Mise en Place works one level deeper, the way an analyst does: it knows what every function does with every field, so one change reaches every function it touches, in every doc of the project.

We searched the Atlassian Marketplace and read the code of other Codegeist 2026 entries on the same theme (December 2026), and we found no other tool that does this. The gallery isn't public yet, so we can't promise there is none.

## What's inside

Open any Confluence space, then **Space apps → Mise en Place**.

| Menu | Screen | What it's for |
| --- | --- | --- |
| Changes | **Changes to Review** | Ready docs that were edited. Open one to see the change and tell the people on its tickets. |
| | **Change Log** | Every decision: what changed, why, who decided, which tickets were told. |
| | **AI Usage** | What each AI job cost, and this month's total. |
| Docs | **Docs in This Space** | Every page and its state: Writing, Ready, Change to Review. Mark a doc as ready here. |
| | **Questions From the AI** | What the AI found unclear, and the answers. |
| How It Knows | **CRUD Matrix**, **Data Dictionary**, **Function List**, **Traceability**, **CRUD Check** | What the app learned, five ways: which function uses which field, each field and its other names, each function's tickets and people, and what no function creates or deletes yet. |
| Try It | **Get Started** | Five steps with sample docs, for a first try. |

On each Confluence page, a small line under the title shows its state ("Mise en Place: Ready") and opens the same window.

**Ask Rovo.** Mise en Place also comes with a Rovo agent. Anyone on the team, a developer, a tester or a project manager, can ask it "Which functions use the phone number?" or "Does the latest change touch my function?" before they ask the analyst. It answers only from what the app learned, the Change Log and the open questions.

## How to try it

**You need:** an Atlassian Cloud site with **Confluence and Jira**.

1. **Install** Mise en Place with [the install link](#mise-en-place). Pick your site, **tick Jira**, and click **Install**. Mise en Place needs both Confluence and Jira.
   - If you miss the Jira box, the app page says so and gives you the install link again.
   - If the install screen says **"Installation failed"**, click **Install** again. (This comes from Atlassian's installer, and it happens only sometimes.)
2. **In Confluence, create a new space** for the sample. **Use one Confluence space per project.** Everything Mise en Place learns belongs to its space, so another project never gets mixed in. A new space comes with a few template pages, so Get Started may say the space already has pages: you can ignore that.
3. **In that space, open Space apps → Mise en Place, then go to Get Started.** It walks you through five steps:
   1. **Load the sample docs.** Five short docs about a clinic booking system, and a Jira space with one ticket per doc.
   2. **Mark the sample docs as ready.** The AI reads each one (30–60 seconds each).
   3. **Edit a ready doc.** Add one line at the end of *Register patient*, then click Update.
   4. **See the change.** Look for *Send reminder SMS*, tagged **From Another Doc**. Then post to the Jira tickets.
   5. **See the comment in Jira.**

Get Started costs about **$0.24** of AI. Each site can use up to **$3 of AI a month**. The top of the app page shows how much is used.

To try your own docs, create another space and mark your docs as ready there.

**Rovo is optional.** Rovo, Atlassian's AI, comes with the Standard, Premium and Enterprise plans of Confluence and Jira. If your site doesn't have it, everything else in Mise en Place still works.

## Why it asks for these permissions

| Permission | Why |
| --- | --- |
| Read Confluence pages, spaces and users | To read your docs, notice edits, and show who marked a doc as ready. |
| Write Confluence pages | Only to create the sample docs in Get Started. |
| Read and write Jira work | To read each function's tickets and people, and post the comment you approve. Get Started also creates the sample tickets. |
| **Manage Jira global settings** | Only to create the sample's own Jira space in Get Started, so the sample never touches your real projects. Jira lets only a Jira admin do this. If you're not one, Get Started lets you pick an existing Jira space instead. |
| App storage | To keep what the app learned, inside your Atlassian site. |

## Your docs and privacy

- Everything runs on Atlassian's own platform (Forge). The app calls no outside servers.
- Your doc text goes only to Forge LLM, Atlassian's hosted AI.
- What the app learns is stored in Forge storage on your site, one space at a time.
- [Privacy policy](https://gist.github.com/ervhint/38ffd31dba85873ee2352aec2703a7ce)

## How it's built

- **Atlassian Forge**, TypeScript, **UI Kit** screens. The screens only call the app's own backend.
- **Confluence trigger:** the page-updated event starts a change check.
- **Forge queue:** each AI job (reading a doc, checking an edit) runs in the background, up to 5 minutes, so the screen never waits.
- **Forge LLM:** Claude Opus 5.5 reads docs and checks changes. If an answer comes back in the wrong shape, Claude Sonnet 5.5 tidies it. An answer cut off at its limit is refused, never saved half-done.
- **Forge storage (KVS):** what the app learned, the questions, the Change Log and AI usage, each kept per space.
- **Rovo agent** (`rovo:agent`) with one read-only action.
- **A cost cap per site:** every AI call checks this month's spend first. It's a Forge variable, so each site's limit can change without new code.
- **Tests:** Vitest, with Forge mocked. Every test makes up its own small project.

## Honest limits

- Mise en Place works on Confluence **pages**, not live docs or whiteboards.
- The AI is good, not perfect. That's why the analyst reviews every change before anyone is told, and every AI answer is tagged as the AI's.
- Reading a doc costs more as a project grows, because the AI gets the whole project picture each time. In a 25-doc test project, it was about five times the cost of the first doc. We'll make this smaller after the hackathon.

## For developers

```
npm ci
npm test                     # Vitest
npx tsc -p . --noEmit        # type check
forge lint
forge deploy -e development
```

The AI cap is the Forge variable `AI_CAP_USD` (dollars per site per month): `forge variables set -e <environment> AI_CAP_USD <n>`, then deploy.

---

*Why the name?* Mise en place is the kitchen habit of measuring and laying out every ingredient before cooking. Everything in its place. When the recipe changes, the cook knows at once which bowls it touches.
