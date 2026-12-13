# Devpost text (submitted 13 Dec)

One block per Devpost field, ready to paste. Inspiration: Laras's words, 9 Dec.

---

## Project name

Mise en Place

## Elevator pitch (the short line under the name, 200 characters max)

A good analyst treats requirements as the heart of the project. Mise en Place keeps them whole, so nothing lives only in someone's head.

## Built with (tags)

forge, ui-kit, typescript, confluence, jira, forge-llm, rovo, forge-storage, forge-queue, vitest

## Category

Apps for Software Teams

## Bonus prize

Best Agents (`rovo:agent`)

---

## About the project (the story, Markdown; submitted 13 Dec, the Best Agents write-up is at its end)

**Requirements are the heart of the project. Usually, one person holds them together. But what if that person is busy? Mise en Place is like a second analyst who knows the project, so nothing lives only in someone's head.**

### Inspiration

I was a business analyst for years, and I know how it feels.

On most teams, the analyst holds the project together. They write the specs, keep track of every requirement, and remember how it all fits: which feature saves a field, which one edits it, which one reads it later.

So when a requirement changes, everyone comes to the analyst. Developers ask what it means for their part. Testers ask if the flow has changed. Nobody else knows where to look, and there's nobody else to ask. When the analyst is busy, a change reaches one team, and another finds out when something breaks.

Maybe that analyst is you.

Every analyst needs someone who remembers more than they do, while the analyst still makes the decision.

### What it does

**An example.** A school plans outings. The client wants one change in *Plan an Outing*: the headcount should count the teachers and parent volunteers too, not only the students. So the analyst updates the doc.

About a minute later, Mise en Place shows what this change affects: **12 functions in 11 other docs.**

- **Book bus**, in *Arrange the Bus*. Its doc says the seats needed are the group size, plus the teachers. But the group size is the headcount, and the headcount now includes the teachers. So every teacher gets two seats, and the bus is booked too big.
- **Calculate fee**, in *Fees and Subsidy*. The price is divided by the group size, which now includes the adults. So every student pays too little.
- …and 10 more, each with what it means for that function and what to check.

It also shows which docs still say the old rule, and how to fix them.

The analyst checks the list, removes or adds a function, writes why it changed, and clicks **Post to Jira Tickets**. Each ticket gets one short comment: what changed, what it means for this ticket, and what to check. Its people are @mentioned. They hear about it today, not when the bus arrives.

Nobody had to remember that *Book bus* counts on the headcount. Mise en Place did.

**How it knows.** Mise en Place learns the project the way an analyst would, doc by doc:
1. **You mark a doc as ready.** The AI reads it and writes down each function, its Jira tickets, and what it **c**reates, **r**eads, **u**pdates or **d**eletes, field by field. You check what it learned and save it.
2. **Each ready doc adds to one picture of the project:** which function uses which field, under whatever name each doc gives it. "Group size" in one doc is "headcount" in another. Analysts call this picture a CRUD matrix. Mise en Place builds it from plain docs, in any layout.
3. **When a ready doc is edited, the app notices.** The AI compares the two versions. Then the app finds every function, in every doc, that uses what changed, under any of its names.
4. **You decide.** Nothing reaches Jira until the analyst reviews the change. You can remove a function, add a "maybe", write the why, or tell nobody.
5. **The picture updates,** so the next change starts from the truth.

Along the way, the AI asks questions like an analyst would, such as "If the number of pax changes after the bus is booked, is the booking changed or sent again?" The analyst can answer, ask the client, or mark it as not needed.

**Ask Rovo first.** Anyone on the team can ask the Mise en Place agent "Does the latest change touch my function?" before they ask the analyst.

**One level deeper.** Most tools check a requirement doc against its own tickets. Mise en Place works one level deeper, the way an analyst does: it knows what every function does with every field, so one change reaches every function it touches, in every doc of the project. We searched the Atlassian Marketplace and read the code of other Codegeist 2026 entries on the same theme, and we found no other tool that does this.

### How we built it

- **Atlassian Forge**, TypeScript, **UI Kit** screens: an app page in each Confluence space, a window on each page, and a line under each page title. The screens only call the app's own resolvers.
- **Confluence trigger** (`avi:confluence:updated:page`): an edit to a ready doc starts a change check. The app also compares versions when the doc list opens, so an edit whose event never came is still found.
- **Forge queue:** each AI job (reading a doc, checking an edit) runs in the background for up to 5 minutes, so no screen waits on the AI.
- **Forge LLM:** Claude Opus 5.5 reads docs and checks changes. Every doc goes to the AI as plain text, and a change check gets only the lines of other docs that mention what changed. If an answer comes back in the wrong shape, Claude Sonnet 5.5 tidies it. An answer cut off at its limit is refused, never saved half-done.
- **Forge storage (KVS):** what the app learned, the questions, the Change Log and AI usage, each kept per space. One Confluence space is one project.
- **Jira:** the app reads each ticket's assignees and watchers, and posts one comment per ticket with @mentions.
- **Rovo agent** (`rovo:agent`) with one read-only action.
- **A cost cap per site:** every AI call checks this month's spend against a Forge variable ($3 a month on each judge's site).
- **No outside servers.** The app sends nothing outside Atlassian: your doc text goes only to Forge LLM.
- **Tests:** Vitest, with Forge mocked, and `forge lint`.

### Challenges we ran into

- **The AI's answers.** Sometimes the AI wrote a list as text, or ran out of room. Every answer now goes through four steps: a clear rule in the prompt, a free cleaner, a cheaper model that only tidies, and, if all that fails, a visible "Couldn't Read" instead of half an answer.
- **Forge's 25-second limit.** Reading a doc takes 30–60 seconds, so every AI job moved to a Forge queue, and the screen asks for the result every few seconds.
- **Cost as a project grows.** In a 25-doc test project, reading the last doc cost about five times the first, because the AI gets the whole project picture each time. A change check now sends only the lines that matter.
- **One install for Confluence and Jira.** At first they were two installs with separate storage, so the Rovo agent in Jira couldn't see what the app learned. Now they share one install. Forge lets only one product be required, so Jira is a box to tick, and the app page says so if it's missed.

### Accomplishments that we're proud of

- The moment it works: one change in *Plan an Outing* reaches *Book bus* in another doc, where the same number goes by another name.
- In a 25-doc test project, one edit found 12 functions in 11 other docs.
- The analyst stays in charge. Nothing reaches Jira without their review, and every AI answer is tagged as the AI's.
- A judge can try it in a few minutes: Get Started creates the sample docs and tickets, and the whole first try costs about $0.24 of AI.

### What we learned

- An old analyst's tool, the CRUD matrix, is exactly what an AI needs to follow a change. The AI reads the docs; the matrix remembers.
- Never trust that an AI answer is complete. Check its shape, and fail loudly when it's wrong.
- Forge gives a lot for free: triggers, queues, storage, an AI, and a Rovo agent, all without a server of our own.

### What's next for Mise en Place

- Cheaper readings for big projects: send only the part of the project picture each doc needs.
- Draft the fix for the other docs that still say the old thing.
- Read specs written in Word or Excel and attached to tickets, not only Confluence pages.
- Let the Rovo agent respect page restrictions inside a space, not only space access.

### Best Agents: the Mise en Place Rovo agent
**Mise en Place** (`rovo:agent`, key `mise-en-place-agent`) is the analyst's helper that anyone on the team asks first, instead of messaging the analyst.

- **What it answers:** "Does the latest change touch my function?", "Which functions use this field?", "What is still waiting for the client?"
- **Where it gets its answers:** one action, **Read the Project** (`read-project`, GET, read only). It asks Confluence, as the person asking, which spaces they can see, and returns for each: the ready docs and who marked them ready, each function with its tickets and the fields it uses (with C/R/U/D letters and other names), the Change Log, and the questions waiting for the client.
- **What it won't do:** guess. If what the app learned doesn't answer the question, it says "I don't know" and names the person who marked the doc ready. It never changes anything; the analyst does that in the app.
- **Why it matters:** the agent is part of the product, not the product. The app learns the project and follows each change; the agent lets everyone else read that knowledge without waiting for the analyst.

**Rovo is optional.** It comes with the Standard, Premium and Enterprise plans. Everything else in Mise en Place works without it.

---

## Bonus write-up: Best Agents

**Mise en Place** (`rovo:agent`, key `mise-en-place-agent`) is the analyst's helper that anyone on the team asks first, instead of messaging the analyst.

- **What it answers:** "Does the latest change touch my function?", "Which functions use this field?", "What is still waiting for the client?"
- **Where it gets its answers:** one action, **Read the Project** (`read-project`, GET, read only). It asks Confluence, as the person asking, which spaces they can see, and returns for each: the ready docs and who marked them ready, each function with its tickets and the fields it uses (with C/R/U/D letters and other names), the Change Log, and the questions waiting for the client.
- **What it won't do:** guess. If what the app learned doesn't answer the question, it says "I don't know" and names the person who marked the doc ready. It never changes anything; the analyst does that in the app.
- **Why it matters:** the agent is part of the product, not the product. The app learns the project and follows each change; the agent lets everyone else read that knowledge without waiting for the analyst.

**Rovo is optional.** It comes with the Standard, Premium and Enterprise plans. Everything else in Mise en Place works without it.

---

## How it meets the Forge requirement

Mise en Place is built only on Forge (`manifest.yml`), started for Codegeist 2026. Modules: `confluence:spacePage` (the app page), `confluence:contentBylineItem` (the window on each page), `trigger` (page updated), `consumer` + `function` (the AI queue), `llm` (Forge LLM), `rovo:agent` and `action` (the Rovo agent). Everything the app keeps is in Forge storage, and it sends nothing outside Atlassian.

## Installation link

https://developer.atlassian.com/console/install/69aa4cf1-a004-42d8-a189-364a12496433?signature=AYABeMjhAeofbegUJyBPCs5OjWYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBBKB3gVOzk3KP4YLEGWG81AAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDEgO79FI6d3sfJgxuAIBEIA7xbt1QFZQ5Z6i9UlROiNXkAzh%2Bw9LSNmaFrakhg8iJAVE2Nhm1NxPpz8TN2Zn5Itnmg99vSeXPNn6tLsAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGJ%2BqfTaIGyvxitdTsej%2Bp1AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMqzrFM7uw4nk7iKWXAgEQgDufFjLRWbEV1f09vh3KntRGS%2F8UG56bj2oLyEn1RKickZCNz%2B4uf%2Bo10IiQ9w%2Bv1ljvLIK55QJt8A7YaAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWa%2BXAyAGy1URrLn3mOPBEwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwYnHAsXcUVjxIV3P4CARCAO1KrYUiWZCtCS4nTCD3Sd3jx14X%2FdVrnY8omeL0tZ8Fs8sMtvCVc86nywpDVWXY5hFiuwiosrrNNrWleAgAAAAAMAAAQAAAAAAAAAAAAAAAAABCokd2ubm71TcsvxIh7Vu3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK6MLl1ZwvQNF4Vzy9Ly%2BAivVy5CPY0KxI2gdd%2FPpoJuNTmuPgyU1%2BPpuIm1Qb2uVwGV%2BXt4kFx3WYIqUrkMg0JFkY%3D&product=confluence&product=jira

## Setup instructions for judges

**You need:** an Atlassian Cloud site with **Confluence and Jira**.

1. **Install** with the installation link above. Pick your site, **tick Jira**, and click **Install**. Mise en Place needs both Confluence and Jira.
   - If you miss the Jira box, the app page says so and gives you the install link again.
   - If the install screen says **"Installation failed"**, click **Install** again.
   - The app asks to **manage Jira settings** only to create the sample's own Jira space. Only a Jira admin can do that; if you're not one, Get Started lets you pick an existing Jira space.
2. **In Confluence, create a new space** for the sample. **Use one Confluence space per project.** A new space comes with a few template pages, so Get Started may say the space already has pages: you can ignore that.
3. **In that space, open Space apps → Mise en Place → Get Started.** Five steps:
   1. Load the sample docs (five short docs about a clinic booking system, and one Jira ticket per doc).
   2. Mark the sample docs as ready. The AI reads each one (30–60 seconds each).
   3. Edit a ready doc: add one line at the end of *Register patient*, then click Update.
   4. See the change. Look for *Send reminder SMS*, tagged **From Another Doc**. Then post to the Jira tickets.
   5. See the comment in Jira.

Get Started costs about $0.24 of AI. Each site can use up to $3 of AI a month; the top of the app page shows how much is used.

**Rovo (optional):** on a site with Rovo, open Rovo chat in Confluence or Jira, pick the **Mise en Place** agent, and ask "Does the latest change touch my function?"

## Links

- Demo video (YouTube): https://youtu.be/qB-0xY6RX18
- Code: https://github.com/ervhint/mise-en-place (make public before the deadline)
- Privacy policy: https://gist.github.com/ervhint/38ffd31dba85873ee2352aec2703a7ce
