# Forma · Enterprise AI Design Studio

Explore an AI architecture, change its workload and investigate why a simulated request failed. Forma includes **100 scenarios across 30 industries and domains**, with a filter for all **50 reference topics**. Use **New design** to turn a fresh requirement into a reviewable scenario.

![Forma design studio showing the architecture, interactive workload and monthly estimate](docs/studio.png)

## Run locally

Use Node.js 22.12 or later and npm. From the project root, run

```sh
npm ci
npm run build
npm start
```

Open [the design studio](http://localhost:3000/). The process listens on port 3000 by default. To restrict it to this machine use `HOST=127.0.0.1 npm start`. The server also reads `PORT`. For local UI development use `npm run dev`. The Vite dev server only runs the browser app.

- **Offline workshop** — `npm run offline` creates `forma-offline.html` in the project root. Open the downloaded file in a browser that allows local scripts. Local file storage varies by browser. Export JSON before closing. Live generation requires the server.
- **Container** — `docker build -t forma-studio .` then `docker run --rm -p 127.0.0.1:3000:3000 forma-studio`. The final image runs as a non-root user.
- **Checks** — install Chromium with `npx playwright install chromium` or set `CHROMIUM_PATH` to an existing executable. Run `npm run check` for unit and HTTP tests, scenario coverage, the production build and browser workflows. Run `npm run coverage` to regenerate the [topic and route index](docs/coverage.md) after editing the catalog.

## Try a workshop

1. In [Scenarios](http://localhost:3000/#/scenarios), set **Catalog → Reference topics** to see the 50 mapped cases. Combine industry, topic, difficulty, progress and search filters. **Match a scenario** reads text or notebook source locally. No notebook is executed. **Learning path** creates a sequence from your goals.
2. In [Design studio](http://localhost:3000/#/studio/knowledge), inspect the gateway, data store and model. Select AWS, Azure, GCP, Cloud agnostic or Hybrid. Compare the current design to a saved version. Use the walkthrough to explain the design and the eight governance prompts to record missing evidence.
3. For the default knowledge assistant, raise load to 5×. Observe the bottleneck. Increase replicas to 12 and quota to 5. Inject a model outage, then enable failover. Inspect the change in estimated monthly spend.
4. In [Simulation lab](http://localhost:3000/#/lab/knowledge/data), select a traffic profile and seed. Open a synthetic record, filter failed checks and select a request ID. Compare its component timings against the other requests. [AI evals](http://localhost:3000/#/lab/knowledge/evals) reports pass rate, missing data, safety and service errors. [Observability](http://localhost:3000/#/lab/knowledge/observe) shows traces. [FinOps](http://localhost:3000/#/lab/knowledge/cost) shows spend by component, cost per 1,000 successes, deployment comparison and reversible savings experiments.
5. Save a version or export a design as JSON, an architecture as SVG, a review as Markdown or costs as CSV. The lab also exports run JSON and record CSV. Use **My designs** to import a design JSON on another device.

![Simulation lab with seeded requests, traffic and evaluation controls](docs/simulation.png)

## Generate a design at request time

Try **New design** with “Triage supplier invoices, detect beneficiary changes and route exceptions to a second approver.” Choose Procurement, Agents and Hybrid. Set traffic, monthly budget and P95 latency. Review the proposal before adding it to your catalog.

| Mode | How it works | What leaves the browser |
| --- | --- | --- |
| Local planner | Applies pattern and domain rules, ranks compatible model, replica and quota combinations, then explains normal traffic, a 3× burst and sustained 3× volume. It reports infeasible targets. | No brief or simulation data. Opening New design on a hosted build checks whether the server offers a model. |
| Live agent | On explicit submission a model drafts the use case. A second call to the same model reviews risks and proposes a test. Local code still calculates capacity and prices. | The selected service receives the requirement and seven design settings through the server, then the draft for review. Two requests may incur charges. |

Live mode is **disabled by default**. Configure an approved model gateway and authenticated ingress using the [live agent guide](docs/live-agent.md). The two roles do not communicate with an existing external chat session. No agent can deploy resources or act on a client system.

## What the results mean

Use invented data. Drafts, generated cases, snapshots, evidence notes and preferences live in the browser profile. The server has no account or shared workspace database. Clearing site data can erase work. A download can contain everything entered in a design.

All scenarios share a nine-component online serving model with scenario-specific inputs, stages, targets, risks and tests. Four guided stages and five common challenges teach design trade-offs. The lab uses deterministic synthetic records and illustrative USD rates. A green check describes a simulation. Real model quality, supplier prices, regional availability, production reliability and approval need separate evidence.

## Engineering and evidence

| Area | Details |
| --- | --- |
| Reference review | [Page-by-page findings](docs/reference-audit.md) · [152-route inventory](docs/page-index.csv) · [50-topic mapping and extensions](docs/coverage.md) |
| Design choices | [Uploaded prototype and prior project patterns](docs/studio-review.md) · [Open-source comparison](docs/landscape.md) |
| Calculations | [Capacity and cost equations](docs/model.md) · [Synthetic records, evals and traces](docs/experiments.md) |
| Architecture | [React interface](src/main.tsx) · [scenario catalog](src/catalog.ts) · [industry extensions](src/industries.ts) · [planner](src/planner.ts) · [simulator](src/engine.ts) · [experiment engine](src/experiments.ts) |
| Pilot planning | [Enterprise hosting and approval gates](docs/enterprise-deployment.md) · [Optional model integration](docs/live-agent.md) · [Third-party notices](public/third-party-notices.txt) |

The screenshots above show Forma. Reference-site captures and private project files are excluded from the application.
