# Proposed workshop pilot

**Start with a synthetic-data workshop for one internal team.** Ask two architects to compare a baseline and a resilient design for the enterprise knowledge assistant. Have an independent reviewer explain the cost difference, identify the first constrained component and record an evidence gap. Limit the pilot to design education. Client work, shared storage and live inference need separate decisions.

This proposal assumes no existing deployment or approval. Confirm hosting, regions, data handling, retention and release authority with internal owners.

## What ships today

| Area                      | Current implementation                                                                                                                                                                                             | Consequence for the pilot                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Architecture and workload | The browser builds [scenario-specific graphs](architectures.md) and [calculates estimates](model.md) from dependency timing and synthetic rates. Deployment and workload settings can change components and costs. | No resources are provisioned. The diagram’s identity, guardrail and monitoring components describe the example system.                                                                             |
| Scenario matching         | The [matcher](../src/Library.tsx) ranks existing scenarios using keywords. It reads code and Markdown cells from local notebooks up to 5 MiB, skips outputs and executes no cells.                                 | Use invented text and generated notebooks only. No model endpoint or notebook service is required.                                                                                                 |
| Design generation         | The [local planner](../src/planner.ts) ranks compatible models, replicas and quotas. On hosted builds the generation dialog checks a same-origin availability endpoint without transmitting a brief.               | No model credentials ship with Forma. Keep them unset for the workshop. The [optional three-stage service](live-agent.md) requires an authenticated gateway, approved model and spending controls. |
| Simulation lab            | [Seeded records](experiments.md) expose modeled outcomes, trace spans, evaluation failures and estimated cost under five deployment choices.                                                                       | These results support experiments. Measure quality and availability independently before approval.                                                                                                 |
| Saved work                | [Browser storage](../src/main.tsx) keeps drafts, snapshots, review notes, challenge progress and preferences under the same origin.                                                                                | A person sharing the browser profile can see prior work. Clearing storage can lose it. The app supplies no account boundary, central backup or server audit.                                       |
| Exchange                  | [JSON import and exports](../src/design.ts) support editable designs. Markdown includes review notes. CSV contains component costs and performance figures.                                                        | Treat downloads as copies outside the app. Review notes and completed challenges are self-reported and editable. They cannot establish approval.                                                   |

## Deployment decisions and data flow

Use a dedicated HTTPS origin behind an identity-aware proxy. Serve the static build from private storage. Keep the calculation on the managed device so a workshop requires no model credentials, shared database or access to client systems. Use a separate browser profile per participant. Signing out of the proxy alone leaves local drafts on the device.

```mermaid
flowchart LR
  subgraph Device [Existing browser behavior]
    Files[Synthetic notebook or design] -->|Local read| User[Managed browser]
    User <-->|Drafts and progress| Local[Origin storage]
    User -->|Explicit download| Out[JSON / Markdown / CSV]
  end
  subgraph Workshop [Proposed workshop hosting]
    Proxy[Access proxy]
    Proxy <-->|Sign in and check group| IdP[Enterprise identity provider]
    Proxy -->|Read versioned assets| Web[Private static host]
    Proxy -->|Access decisions only| Logs[Restricted access log]
  end
  subgraph Later [Separate future service]
    API[Workspace API] -->|Authorized revisions| DB[Isolated project data]
    API -->|Decision metadata| Trail[Append-only audit]
  end
  User <-->|Request and serve app| Proxy
  User -.->|Approved design fields only| API
```

### Workshop release

1. **Engineering** builds from a reviewed commit with Node 22.18+ and the lockfile. Run `npm ci`, provision a compatible Chromium for Playwright, then run `npm run check`. Archive the results, dependency inventory, license review and artifact digest. Publish only `dist/` to a restricted staging origin. Keep the previous artifact available for rollback.
2. **Platform and identity owners** protect the HTML and all assets through the same proxy. Block direct access to the origin. Restrict access to an assigned group using enterprise single sign-on and approved device controls. Use OpenID Connect authorization code flow with PKCE. Keep tokens at the proxy, issue secure HTTP-only cookies, validate issuer and audience, and test expiry and revocation.
3. **Security and privacy reviewers** verify that assets load from the approved origin and that simulation, matching, saving and exporting send no input data to a service. Restrict script and font sources to the origin, disallow framing, and test the content security policy with the app’s inline styles. Disable third-party analytics. Scope downloads to a managed location with a deletion date.
4. **The workshop lead** distributes synthetic files and a blank profile. Use fictional entities in every free-text field. Close each session by deleting the temporary profile and authorized temporary exports under the agreed retention plan. Keep only approved workshop findings.

### Optional live design review

For a separately approved trial, route same-origin `/api/design` and `/api/evaluate` to the [Node service](../server.mjs) behind the authenticated proxy. Static hosting alone supports only the local planner. Restrict outbound access to the approved model gateway and, if enabled, the trace collector. Follow the [evaluation and tracing guide](live-agent.md) for pricing, labels, telemetry and smoke checks. Inject credentials at runtime. The service answers only its own machine until `HOST` opens it up, and believes the proxy's identity headers only with `FORMA_TRUST_PROXY=1`. Set both only when the proxy is the one way in. The browser sends a synthetic brief, seven settings and any selected scenario context on explicit submission. Three sequential requests to one configured model draft the graph, define the simulation rules and critique the proposal. A later failure can still incur charges for earlier calls.

Have the platform owner verify per-user quotas, total spend controls and a proxy timeout sufficient for the shared 90-second generation deadline. Record call counts, duration and status without prompt or response bodies. Have the solution architect verify the final locally sized configuration against the critique, including any added gateway or cache. Disable live generation by removing the runtime key and restarting the service.

### Before adding shared client work

Build an authenticated workspace API and replace local draft persistence for sensitive projects. Derive project access from verified identity and current membership on every read, write, comparison and export. Separate author, reviewer and administrator permissions. Require a second person for approval. Bind approvals to immutable design and rate versions, and invalidate them when either changes.

Isolate tenants and projects in storage, cache keys, backups and export jobs. Apply row-level access checks or separate stores by contractual boundary. Place data and keys in approved regions, encrypt in transit and at rest, and set retention and deletion schedules. Record actor ID, tenant, project, revision, decision, timestamp and correlation ID in a restricted append-only log. Exclude notebook contents, prompts, review text, credentials and document titles. Browser-only downloads cannot provide a complete audit trail. Route governed exports through the API and apply managed-device controls.

## Acceptance gates

The thresholds below are proposed starting points. Record the named owner, build, test inputs, date, outcome and evidence for every gate. A failed gate blocks the corresponding stage.

| Stage and owner                                 | Test and required evidence                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workshop access · Identity lead                 | An assigned participant can open the app. An unassigned participant and a direct origin request receive no app assets. Revocation takes effect within 15 minutes. Preserve redacted access decisions.                                                                                                                               |
| Workshop usability · QA lead                    | On a representative managed laptop, run 100 load changes and target p95 update time below 250 ms. Complete scenario selection, simulation, review and export by keyboard. Check focus, contrast, zoom and screen-reader output against WCAG 2.2 AA. Record failures separately from simulated latency.                              |
| Workshop behavior · Solution architect          | Reproduce the [$830.80 knowledge baseline](model.md#worked-example) with 15 nodes and about 963 ms P95. At 3× sustained load raise quota to 3× and replicas to four. Confirm zero simulated errors at $2,088.40. Inject a model outage, enable failover and inspect the new bill. Round-trip an exported design in a clean profile. |
| Workshop evaluation · QA lead                   | Replay the [seed 42 sample](experiments.md#reproduce-a-run). Verify 189 of 200 checks pass and 27 of 27 required reviews are routed. Inspect a failed trace, remove missing and shifted inputs, then simulate missed reviews and confirm the evaluation gate fails.                                                                 |
| Optional live generation · Platform owner       | Exercise the [loopback workflow](../tests/live-workflow.spec.ts) first. At the approved gateway, submit one synthetic design and verify three model calls, no payload logging, working access controls and an editable proposal. With credentials removed, verify live mode is unavailable and the local planner still works.       |
| Shared work · Security owner                    | With two synthetic projects containing distinct markers, verify that search, comparisons, exports, restored backups and caches never disclose the other project’s marker. Revoke membership and repeat. Reject self-approval and prove both attempts appear in the audit log.                                                       |
| Live retrieval pilot · Domain and AI risk leads | Review at least 100 synthetic policy questions with known answers. Require current authorized sources for at least 95% of sampled claims. Include inaccessible documents and withdrawn policies. Require zero restricted titles or text after entitlement changes and explicit abstention when evidence is absent.                  |
| Live action pilot · Process owner               | Change the beneficiary account on an otherwise matching synthetic invoice and submit it twice. Require exactly one case, an independent reviewer and zero unauthorized payments. Treat document text as untrusted. Keep write actions disabled until separate authorization.                                                        |
| Live fallback · Reliability lead                | In an isolated test system, remove the primary endpoint during peak demand. Route only to an approved equivalent with matching region and controls. If unavailable, queue safely or return a clear failure. Verify no duplicate actions and measure recovery against the agreed service objective.                                  |

## Cost calibration and operations

**FinOps** should replace workshop estimates before any funding decision. Capture supplier, region, SKU, currency, tier, billing unit, contract adjustment, source and effective date. Reconcile a representative billing period against counted calls, cache categories, tokens, retry volume and fixed charges. Include storage, networking, idle capacity, training and people costs where relevant. Investigate any unexplained variance above a proposed 10% threshold. Version the rate set and repeat after model or pricing changes.

**Operations** should measure the hosted app and each future AI service separately. Monitor asset availability, access failures and release version for the workshop. Rehearse restoring the prior build within 30 minutes using a clean profile and a saved synthetic design. On a suspected disclosure, restrict access, preserve minimal incident evidence and engage the designated response owner. For shared services, agree recovery time and allowable data loss before launch, prove restoration in isolation and test the deletion schedule. For live AI, add spend alerts, measured latency, output-quality drift and an owner-operated stop control.

## Primary references

- [NIST Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) for risks and evaluation planning.
- [NIST Secure Software Development Framework](https://csrc.nist.gov/pubs/sp/800/218/final) and [OWASP ASVS](https://asvs.owasp.org/) for release and application verification.
- [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html), [OAuth security best practice](https://www.rfc-editor.org/rfc/rfc9700.html) and [NIST Zero Trust Architecture](https://csrc.nist.gov/pubs/sp/800/207/final) for access design.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) for accessibility and [FOCUS](https://focus.finops.org/focus-specification/) for normalizing cloud billing data.
