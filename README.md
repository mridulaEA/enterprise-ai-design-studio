# Forma · Enterprise AI Design Studio

Explore an AI architecture, change its workload and investigate why a simulated request failed. Forma includes [112 distinct dependency graphs across 38 industries and domains](docs/architectures.md), with a filter for all **50 reference topics**. Use **Design agents** to revise the selected case or **New design** to start from a fresh requirement.

**[Open the live studio](https://studio.enterpriseaitech.com/)**. [Rush Hour](https://studio.enterpriseaitech.com/rush-hour/) runs beside it and follows single requests through 198 systems under load ([about it](rush-hour/README.md)).

![Forma design studio showing the architecture, interactive workload and monthly estimate](docs/studio.png)

## Run locally

Use Node.js 22.18 or later and npm. From the project root, run

```sh
npm ci
npm run build
npm start
```

Open [the design studio](http://localhost:3000/). The process listens on port 3000 and answers only this machine. To let others reach it, put it behind a proxy that signs people in and use `HOST=0.0.0.0 npm start`. The server also reads `PORT`. For local UI development use `npm run dev`. The Vite dev server only runs the browser app.

- **Offline workshop** — `npm run offline` creates `forma-offline.html` in the project root. Open the downloaded file in a browser that allows local scripts. Local file storage varies by browser. Export JSON before closing. Live generation requires the server.
- **Container** — `docker build -t forma-studio .` then `docker run --rm -p 127.0.0.1:3000:3000 forma-studio`. The final image runs as a non-root user.
- **Checks** — install Chromium with `npx playwright install chromium` or set `CHROMIUM_PATH` to an existing executable. Run `npm run check` for unit and HTTP tests, catalog and architecture checks, the production build and browser workflows. The live-mode test uses a local model fixture. After editing the catalog or simulation rules, regenerate the [topic and route index](docs/coverage.md) with `npm run coverage` and the [architecture inventory](docs/architectures.md) with `npm run architectures`.

## Publish the static workshop on GitHub Pages

1. Run `npm run check:pages` to build `dist-pages/` and test it in Chromium under a project URL. The test checks the files, local planning, reloads, outages and provider comparisons. It blocks and reports unexpected HTTP requests, including calls to the model API. The full `npm run check` also runs this test.
2. Deploy only the contents of `dist-pages/`, including `.nojekyll` and `CNAME`, at the root of the `gh-pages` branch. Keep the `rush-hour/` folder that is already there, because it serves the second app on the same site. A merge into `main` leaves that branch unchanged.
3. In the repository's **Settings → Pages**, choose **Deploy from a branch**, **gh-pages** and **/ (root)**. Select **Save**. Check the repository's visibility separately. Hosting a public Pages site from a private repository requires a plan that supports it.
4. Once GitHub reports a successful deployment, open **Visit site**. Reload the Simulation lab on a saved URL and check that **New design** shows **Browser only**. The local test runs without publishing or changing repository settings.

The public build uses relative paths and hash routes. It runs the local planner, all 112 cases, simulations, exports and comparisons in the browser. It omits the live agent control and sends no design requests. Use synthetic examples only. Rush Hour is served from `rush-hour/` on the same branch, and both studios link to each other in the top navigation bar.

## Replay a component outage

Choose **Scenarios → Catalog → Incident workshops** for twelve guided cases. Select **Simulate → Observability → Run outage**. The comparison holds the seed, traffic and controls fixed. Select the first affected request, inspect the skipped dependencies and restore the component. The [workshop guide](docs/field-exercises.md) lists the review rule, cost driver and recovery evidence for each case.

The [engineering review](docs/engineering-review.md) explains the open-source comparison and remaining limits. The catalog, simulations and outage comparisons work in the static build.

## Try a workshop

1. In [Scenarios](http://localhost:3000/#/scenarios), set **Catalog → Reference topics** to see the 50 mapped cases. Combine industry, topic, difficulty, progress and search filters. **Match a scenario** reads text or notebook source locally. No notebook is executed. **Learning path** creates a sequence from your goals.
2. In [Design studio](http://localhost:3000/#/studio/knowledge), inspect the gateway, data store and model. Select AWS, Azure, GCP, Cloud agnostic or Hybrid. Compare the current design to a saved version. Use the walkthrough to explain the design and the eight governance prompts to record missing evidence.
3. Check the [knowledge baseline](docs/model.md#worked-example) of $830.80 per month and about 963 ms P95. Raise load to 5×. Observe the bottleneck. Increase replicas to 12 and quota to 5. Inject a model outage, then enable failover. Compare the new spend with the baseline.
4. In [Simulation lab](http://localhost:3000/#/lab/knowledge/data), select a traffic profile and seed. Open a synthetic record, filter failed checks and select a request ID. Compare its component timings against the other requests. [AI evals](http://localhost:3000/#/lab/knowledge/evals) reports pass rate, missing data, safety and service errors. [Observability](http://localhost:3000/#/lab/knowledge/observe) shows traces. [FinOps](http://localhost:3000/#/lab/knowledge/cost) shows spend by component, cost per 1,000 successes, deployment comparison and reversible savings experiments.
5. Save a version or export a design as JSON, an architecture as SVG, a review as Markdown or costs as CSV. The lab also exports run JSON and record CSV. Use **My designs** to import a design JSON on another device.

![Simulation lab with seeded requests, traffic and evaluation controls](docs/simulation.png)

## Generate a design at request time

Try **New design** with “Triage supplier invoices, detect beneficiary changes and route exceptions to a second approver.” Choose Procurement, Agents and Hybrid. Set traffic, monthly budget and P95 latency. Review the proposal before adding it to your catalog.

| Mode          | How it works                                                                                                                                                                                                     | What leaves the browser                                                                                                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local planner | Applies domain rules to assemble dependencies, synthetic fields, a review condition, a cost driver and an alert. It ranks model and capacity options against normal traffic, a 3× burst and sustained 3× volume. | No brief or simulation data. Opening either generation dialog on a hosted build checks whether the server offers a model.                                                                                                                |
| Live agent    | The same model performs three sequential tasks. It drafts the use case and graph, defines the simulation inputs and rules, then critiques both proposals. Local code sizes and prices the design.                | On explicit submission, the service receives the requirement, seven settings and, for an existing case, its title, source, action, metric, risk and test. Later calls also include earlier outputs. Up to three calls may incur charges. |

Live mode is **disabled by default**. No model credentials ship with the app. Configure an approved endpoint and authenticated private gateway using the [live agent guide](docs/live-agent.md). The browser receives one complete proposal for manual review. Check its assumptions against the final configuration after local sizing or edits. No agent can deploy resources or act on a client system.

On an approved server, the design dialog streams stage progress. **AI evals → Run live evaluation** makes one separate request to test a model against the selected scenario’s routing rule. Inspect measured timings and usage in **FinOps** or **Observability**. The server can export content-free traces. [Reconcile costs](docs/billing-reconciliation.md) against a local trace-linked statement. The [open-source assessment](docs/open-source-assessment.md) covers nine implementation options and tests for further adoption.

## What the results mean

Use invented data. Drafts, generated cases, snapshots, evidence notes and preferences live in the browser profile. The server has no account or shared workspace database. Clearing site data can erase work. A download can contain everything entered in a design.

Each case has a dependency graph, sample data, review rule, cost driver and monitoring threshold. Parallel branches can overlap. Inspect a component to simulate its outage and trace skipped downstream work in the lab. Four guided stages and five common challenges teach design trade-offs. A green check describes a simulation using synthetic records and illustrative USD rates. Real model quality, supplier prices, regional availability, production reliability and approval need separate evidence.

## Engineering and evidence

| Area                 | Details                                                                                                                                                                                                                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog              | [50 reference topics and 62 extensions](docs/coverage.md) · [adoption checks for the reference topics](docs/adoption-checks.csv)                                                                                                                                                                           |
| Integration evidence | [Portfolio review and engineering checks](docs/integration-evidence.md) · [Live workflow](docs/live-agent.md) · [Billing reconciliation](docs/billing-reconciliation.md)                                                                                                                                   |
| Design choices       | [Uploaded prototype and prior project patterns](docs/studio-review.md) · [Tools that complement the studio](docs/landscape.md)                                                                                                                                                                             |
| Calculations         | [Capacity and cost equations](docs/model.md) · [Synthetic records, evals and traces](docs/experiments.md)                                                                                                                                                                                                  |
| Architecture         | [React interface](src/main.tsx) · [scenario catalog](src/catalog.ts) · [industry extensions](src/industries.ts) · [local planning rules](src/localAgents.ts) · [capacity planner](src/planner.ts) · [graph contract](blueprint.mjs) · [simulator](src/engine.ts) · [experiment engine](src/experiments.ts) |
| Pilot planning       | [Enterprise hosting and approval gates](docs/enterprise-deployment.md) · [Optional model integration](docs/live-agent.md) · [Third-party notices](public/third-party-notices.txt)                                                                                                                          |

The screenshots above show Forma. Private project files are excluded from the application.
