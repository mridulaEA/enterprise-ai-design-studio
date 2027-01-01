# Rush Hour

An enterprise AI design studio you can drive. Pick a real business use of AI, turn up the load, watch where it stops, fix it, and price it on AWS, Azure, Google Cloud, a hybrid setup or a cloud-neutral stack.

**[Open the live studio](https://studio.enterpriseaitech.com/rush-hour/)**

Every system is drawn as a transit map. Parts are stations, the jobs they do are lines, and the small circles moving along them are requests from the last test run.

![A launch-day system at three times its planned load. Three stations have turned red, and lines of waiting requests have formed at two of them.](docs/img/lab.png)

## Start it

You need Node.js 22.18 or later.

```sh
cd rush-hour
npm ci
npm run dev
```

Open the address it prints. To make a version you can host anywhere, run `npm run build` and serve the `dist` folder. To make **one file that opens without a server**, run `npm run offline` and open `rush-hour.html`.

The standalone app runs the simulator and stores work in your browser. There is no account, no server and no tracking. Your documents and code are read in the page too. Even so, use made-up inputs unless your organisation allows real ones. Two things can reach out, and only when you ask. Give it the address of a public repository, and the page asks GitHub for the files. A compatible host can offer an optional **Ask Claude** button, which sends the description to the host for wording suggestions. Simulation, control checks and quality scores run locally.

## What is in it

| | |
| --- | --- |
| **198 scenarios** | 170 across 24 industries, and 28 that practise a skill: FinOps, evals, security and governance, reliability and platform. Each has its own walkthrough, and 22 open in the middle of a problem. |
| **22 kinds of system** | Knowledge assistant, agent that takes action, team of agents, document line, voice agent, questions to your data, shared AI gateway, instant decision, nightly forecast, vision on site, private model platform, connected knowledge, drafting with review, software delivery agent, personal recommendations, early warning, test and release line, live chat, recordings into notes, browser agent, creative studio, and a tuned model. |
| **5 platforms** | 206 products with list prices and limits, in the United States and Europe. 272 prices come from the vendors' own lists, and the other 39 say that they are assumptions. |
| **A real simulation** | Each request is followed through queues, limits, retries, timeouts, loops and failures. The same settings always give the same run. |
| **Your own work** | A brief in PDF, Word, PowerPoint or Excel, a whole repository, a few sentences or a drawing becomes a system you can run. |

![The scenario list, as a departures board](docs/img/scenarios.png)

## A ten-minute tour

1. **Watch a system being built.** Open *Card dispute agent* and choose *Build it step by step*. Each step breaks something, then adds the part that fixes it.
2. **Break one yourself.** In the lab, drag *Load* past the *Breaks* mark and press *Run*. Choose a station to stop it, slow it down, change its product or take it out.
3. **Find the way back.** In *Fix*, press *Find a plan*. It tries every change, keeps the best, repeats, and drops any step that did not matter. It never offers a fix that removes a safeguard.
4. **Ask the hard questions.** *Tests* shows scores with the luck in them. *Safeguards* ties each control to NIST AI RMF, ISO/IEC 42001, OWASP and the EU AI Act. *Board* lets nine people vote, and each may only argue from what was measured.
5. **Talk about money.** *Cost* shows the formula and the source behind every line. *Business case* starts from careful guesses and shows which one matters most.
6. **Take it away.** Terraform for three clouds, Bicep, a Helm chart, C4 and data-flow diagrams, an Excel workbook with live formulas, a decision record, a bill of materials, a risk register, a test set, a runbook and a full design pack.
7. **Bring your own.** In *Your own*, choose a brief or press *Try a sample brief*. Every requirement is followed to the part of the design that answers it, and the answers change as you change the design.

![Fourteen requirements from a brief, each beside the part of the design that answers it](docs/img/brief.png)

![The plan search has found three changes that bring the system back to its goal](docs/img/fix.png)

There is more outside the lab. **On call** has sixteen incidents with one hidden cause each. **Ideas** has thirty things to move with your own hands. **Portfolio** puts many systems on one budget and one account. **Your work** moves what you made to another computer. The [guide](docs/guide.md) covers every page.

## Save and replay a run

The simulator follows synthetic events through queues, retries, faults and model routes. Test scores are samples from configured assumptions. No inference endpoint, live user traffic or deployed infrastructure is involved. Verify quality, quotas, prices and controls independently before using a design for a project.

The lab starts with seed 7 and a target of 900 requests. **Run for longer** changes the target to 6,000 across the lab, comparisons and exports. **Use standard run** switches back. The completed count varies with traffic and processing time. A run with no completed requests is untested. The business case reprices infrastructure at each month's modeled adoption. The uncertainty chart samples an interpolation of 101 cost estimates.

- **Compare** saves up to 12 named versions per system. At the limit, export a version you want to keep and delete one before saving again. **Undo** restores the previous design, traffic, evaluation and business settings without removing saved versions.
- **Take it away → Design file** exports a version 2 JSON document. It records the engine version, configuration, fault windows, declarations, traffic profile, seed, sample target, evaluation settings and business overrides. It includes the details and drawing of a custom system, and what its brief asked for. Review this content before sharing. A code-derived system stores its description and settings, excluding the source file.
- **Open one you were sent** accepts the JSON text, a catalog design code or a catalog link. Custom designs use JSON to keep text and drawings out of links. Opening a duplicate custom ID creates another copy. The importer validates inputs and rebuilds the plan from the drawing or a built-in pattern. An older catalog file opens with a warning and defaults for missing fields. Older custom files without definitions cannot reconstruct the original drawing.
- Browser storage is local to a device and origin. **Your work** saves everything to one file, or keeps two computers in step through a folder you already sync. Unchanged tabs skip saving. Changes to different systems merge on save. If another tab has edited the same record, export your in-memory design before reloading. If the browser denies storage, export before closing. Keep the app build and rate data alongside JSON when reproducibility matters.

## Use it in a pipeline

```sh
npm run simulate -- bank-dispute --on azure --load 3 --shape spike --down llm
npm run simulate -- --design my-design.json
npm run read -- brief.pdf
npm run read -- path/to/repository
```

A design file uses its saved traffic profile, seed and sample target. Specify `--shape`, `--seed`, `--requests`, `--down` or `--slow` to test a deliberate variation. A scenario name alone uses its ordinary-day configuration. Some lab scenarios open with an incident, so export their design to reproduce that incident.

`--json` includes both the requested sample size and completed count. `--list` shows every scenario. Exit codes are 0 for a pass, 1 for a missed or untested goal and 2 for an invalid design file.

`read` lists the requirements in a brief, or the parts and risks in a repository. It ends with code 1 when something has to be fixed now, and 2 when it cannot read what it was given.

## Check it

```sh
npm run check
```

This validates the library, runs about 600 unit and command-line tests in about a minute, and builds the app. The suite exercises every scenario on every platform on an ordinary day and compares modeled queues with the textbook formula.

To check replay and browser persistence separately, install the parent project's dependencies and Chromium first. The final command launches an isolated local preview of the production build and closes it after the checks. Set `CHROMIUM_PATH` to use an existing browser installation.

```sh
# From rush-hour/
(cd .. && npm ci && npx playwright install chromium)
npx vitest run tests/replay.test.ts tests/workspace.test.ts
npm run build
node tests/replay.browser.mjs
```

The browser check covers closing a stale tab, simultaneous edits with separate downloads, the version limit, long runs across reload and spike replay. It also checks cancellation of outdated savings searches, imports into fresh storage, Back after opening a shared link and keeping pinned products during platform comparisons.

## What is real, and what is not

| Real | Ours |
| --- | --- |
| Prices read from vendor lists on 1 January 2027 | 39 prices with no public list, such as your own servers |
| Limits that vendors publish | Limits that vendors do not publish, marked *Our assumption* |
| The maths for queues, sampling and money | Loads, token counts, response times and starting test scores |
| Framework names, clauses and dates | How strongly each layer stops an attack, and how each choice moves quality |

Use it to find the right questions and the right order of size. Test your own system before you spend money. The EU AI Act reading is a first look to take to your lawyers, not legal advice.

## Read more

| Guide | For |
| --- | --- |
| [Every page, one by one](docs/guide.md) | People using the studio |
| [How the numbers are made](docs/model.md) | Anyone who doubts one |
| [Prices and limits](docs/prices.md) | Keeping them up to date |
| [Safeguards and frameworks](docs/governance.md) | Risk, legal and security |
| [How the code fits together](docs/architecture.md) | Developers |
| [Add a scenario, a pattern or a product](docs/extend.md) | Making it yours |
| [Put it online](docs/hosting.md) | Hosting it for a team |

Third-party software is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
