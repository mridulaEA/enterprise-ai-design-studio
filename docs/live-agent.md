# Optional live design generation

The studio defaults to a local planner. Selecting **Live agent** and submitting a brief sends the eight fields below and any supplied scenario context to the configured model service through the studio server. Each completed design uses **three potentially billable model requests**. Use synthetic requirements only. Omit client information, personal records, secrets and internal infrastructure details.

## What each pass does

1. **Architecture agent.** It proposes a scenario and a directed component graph. The four stages cover identity, data, decisions and operations. The [server adapter](../agent.mjs) checks the scenario and [graph validator](../blueprint.mjs) checks component types, connectivity and dependency order before sharing the result.
2. **Simulation agent.** It receives the validated scenario, graph and original constraints. It designs a synthetic record schema, review rule, cost driver and monitoring threshold. Only specialist components in the graph are offered as cost drivers. The server rejects references to absent components and attempts to replace the graph.
3. **Review agent.** A fresh request includes the original constraints, scenario and validated blueprint. The reviewer checks the design and simulation assumptions together and proposes a mitigation and acceptance test. The same configured model serves all three roles, so they can share blind spots.

All three calls run sequentially during one request. The browser receives one complete result. A failed pass stops the workflow and returns no partial design. The [studio](../src/Generator.tsx) uses the [local planner](../src/planner.ts) for sizing. Review the narrative against the resulting configuration and validate business outcomes separately. The server treats outputs as data. It grants no tools or deployment privileges, runs no generated code and makes no infrastructure changes.

## Configure an approved private service

**Place the server behind an authenticated private gateway before enabling live requests.** The adapter checks browser origin and limits volume. It provides no sign-in, tenant isolation or user-specific spending limits. Prevent direct access to the server. Have the gateway enforce membership, per-user and shared quotas, an approved public host and TLS. Preserve that host in `Host`, overwrite `X-Forwarded-Proto` with `https` at TLS termination, set `FORMA_TRUST_PROXY=1` so that the server believes it, and preserve the browser’s `Origin`.

Inject these settings at server start through the deployment secret manager. Keep them out of browser code, build arguments, committed files and request logs.

| Runtime variable       | Expected value                                                                                                                                                                                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FORMA_AGENT_URL`      | Exact Chat Completions URL, including its path. For example, `https://gateway.example.invalid/v1/chat/completions` illustrates the format only. HTTPS is required except on `localhost`, `127.0.0.1` and `[::1]`. Redirects, embedded credentials and fragments are rejected. |
| `FORMA_AGENT_KEY`      | A restricted server-side bearer token with an explicit spend ceiling and rotation owner.                                                                                                                                                                                      |
| `FORMA_AGENT_MODEL`    | The model ID exposed in the UI. Use a non-sensitive name of up to 120 characters.                                                                                                                                                                                             |
| `FORMA_ALLOWED_ORIGIN` | Optional exact public browser origin (for example, `https://studio.example.invalid`) when an enterprise reverse proxy rewrites the upstream `Host` header.                                                                                                                    |
| `FORMA_TRUST_PROXY`    | Set to `1` only when a proxy in front sets `X-Auth-Request-User`, `X-Forwarded-User` or `X-Amzn-Oidc-Identity` and `X-Forwarded-Proto`, and removes the ones that callers send. Limits then apply to each person. Without it these headers are ignored, and limits apply to each network address. |

Use an OpenAI-compatible gateway supporting system and user messages, JSON object response mode, `max_tokens` and a non-streaming `choices[0].message.content` string. The output limits are 3,000 tokens for architecture, 1,000 for simulation and 600 for review. Allow for repeated input context when budgeting. All calls share a 90-second deadline. Check the service’s data location, retention and logging terms. Restrict server egress to that approved endpoint. Disable prompt and response capture in infrastructure logs.

Build with `npm ci` and `npm run build`, then run `npm start` with the runtime settings. The static build alone cannot serve this API. To disable generation, remove the key and restart. Missing or invalid settings disable all model calls.

## HTTP contract

**GET `/api/design`** returns `{"available":false,"model":""}` when disabled. An enabled response contains `available: true` and the configured model ID. This checks configuration only. It makes no model call, tests no credentials and discloses no endpoint.

**POST `/api/design`** accepts same-origin, uncompressed UTF-8 JSON. A new brief requires these fields.

```json
{
  "brief": "Compare synthetic bids and flag delivery risks.",
  "industry": "Procurement",
  "family": "RAG",
  "provider": "Hybrid",
  "users": 150,
  "requests": 5,
  "budget": 1500,
  "latency": 3000
}
```

The brief accepts 8–2,000 characters and industry accepts 1–80. Family and deployment must match the UI options. Positive integer limits are one billion daily users, one million daily requests per user, one billion USD per 30 days and 86,400,000 ms P95. The deployment field describes the system being designed. A caller cannot select a model endpoint or supply credentials.

An existing scenario may add one `context` object with exactly six required textual fields. Its `title` accepts up to 150 characters, `source` and `action` up to 180 each, and `metric`, `risk` and `test` up to 1,000 each. Review these fields for sensitive material before submission.

Success returns a `scenario` object, a `blueprint` object and a `review` string. Scenario keys are `title`, `brief`, `source`, `action`, `metric`, `risk`, `test` and `stages`. Limits are 100 characters for title, 600 for brief, 120 each for source and action, 360 each for metric, risk and test, and 600 per stage across exactly four stages. Review text is limited to 900 characters.

### Example blueprint for a synthetic bid review

```json
{
  "nodes": [
    { "id": "client", "label": "Bid reviewer", "after": [] },
    { "id": "guard", "label": "Supplier access check", "after": ["client"] },
    { "id": "gateway", "label": "Private gateway", "after": ["guard"] },
    { "id": "app", "label": "Comparison service", "after": ["gateway"] },
    { "id": "data", "label": "Bid packets", "after": ["app"] },
    { "id": "ocr", "label": "Extract bid pages", "after": ["data"] },
    { "id": "model", "label": "Compare delivery dates", "after": ["app", "ocr"] },
    { "id": "monitor", "label": "Audit citation coverage", "after": ["model"] }
  ],
  "schema": {
    "category": "bid_class",
    "choices": ["service", "hardware"],
    "measure": "delay_days",
    "min": 0,
    "max": 90
  },
  "evaluation": {
    "name": "Late delivery",
    "field": "measure",
    "operator": "gte",
    "value": 10,
    "action": "Notify buyer"
  },
  "finops": { "node": "ocr", "driver": "Bid pages processed", "units": 3 },
  "monitoring": { "node": "model", "signal": "Bid comparison latency", "thresholdMs": 1200 }
}
```

Here a ten-day delay triggers review while a nine-day delay does not. At the proposed volume of 750 requests per day, three pages per request correspond to 2,250 pages per day before caching or retries. Obtain a supplier rate before quoting currency. Compare the model’s own latency against 1,200 ms and the full request against 3,000 ms. These values illustrate assumptions for the reviewer to challenge.

Graphs contain 7–18 unique components in dependency order, starting with the client. Every later node depends on one to three earlier nodes. Labels are limited to 36 characters. The synthetic schema supports 2–6 category choices and one integer range. A review rule selects a category by equality or a numeric value by an inclusive upper or lower bound. Only the fixed operators `equals`, `gte` and `lte` are accepted. Cost units must be between 0.01 and 1,000 per request. Monitoring thresholds must be between 1 and 86,400,000 ms. Unknown fields are rejected.

### Failure handling

| Status                       | Meaning                                                                                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400, 403, 405, 408, 413, 415 | Invalid input, origin, method, upload time, size or content type. The upload limit is 16 KiB and eight seconds.                                             |
| 429                          | Each caller can have two active requests and twelve starts per rolling minute. Each process allows eight active requests and 48 starts per rolling minute across callers. Retry after one minute. |
| 502, 503, 504                | Invalid or failed provider response, disabled service or shared timeout. Each provider response is capped at 64 KiB. Errors omit upstream content.          |

The adapter writes no prompt or response logs. A failed or canceled request may still incur provider charges. Monitor counts, response codes, duration and spend without recording payloads.

## Verification

`npm test` runs the [loopback HTTP tests](../tests/agent.test.ts) with synthetic credentials. They check disabled configuration, role separation, optional context, graph integrity, evaluation domains, cost and monitoring references, error handling, deadlines and capacity limits. Before enabling the pilot, verify sign-in and access revocation, run one approved synthetic brief through the intended gateway, review all three calls in billing metadata and confirm that no payloads appear in logs.

## Test the routing policy with a live model

On a configured hosted build, open **AI evals**, review the current rule and choose **Run live evaluation**. The browser submits up to 12 synthetic records in one additional billable call. It prioritizes distinct outcomes, authorized missing fields, unseen categories, blocked inputs and rule boundaries when present in the current seed. Change the seed or fault mix to broaden coverage. This targeted sample is unsuitable for estimating production accuracy.

The same-origin `POST /api/evaluate` endpoint accepts exactly the blueprint's `schema`, `evaluation` and an array called `records`. Each item has only an authorization boolean named `authorized`, the categorical field and the integer measurement. The value `unseen` simulates drift. A null measurement indicates missing data. The adapter validates these domains, removes descriptive policy text and asks the model to return one decision per zero-based index. The model receives no expected labels. The scorer applies these rules in order.

1. Block an unauthorized request even when its data is also invalid.
2. Reject an unseen category or a missing measurement.
3. Review an exact category match or a measurement meeting the inclusive threshold.
4. Process other records.

A missing, duplicate, unknown or malformed decision invalidates the entire response. A valid response can still have a poor score. The browser verifies the reference decisions against the simulator. Counts of missed blocks and missed reviews include their denominators. A class with no examples is untested. The live test measures adherence to the routing rule. Domain truth, answer quality, retrieval faithfulness and business outcomes require independently labeled examples.

The last evaluation receipt stays visible in **FinOps** and **Observability** for the same experiment. Export it before changing the experiment, leaving the lab or reloading. The design dialog has a separate receipt for the three design calls. These receipts contain measured calls. The proposed system's monthly spend, capacity, component spans and P95 remain synthetic projections.

## Stream progress and collect evidence

Both POST endpoints honor `Accept: application/x-ndjson`. The server emits one JSON object per line. A `start` identifies the stage and trace. A `stage` reports elapsed time and available usage after validation. Only a final `result` contains usable output. A terminal `error` includes a safe failure message and receipt. Treat a disconnected stream or a missing terminal event as incomplete. The HTTP status can already be 200 when a stage fails. Preserve chunked responses at the authenticated proxy and disable buffering. Canceling a request aborts unfinished provider calls, though incurred charges may remain. Standard JSON design responses retain the original contract.

| Optional server setting | Meaning |
| --- | --- |
| `FORMA_INPUT_USD_PER_MILLION` and `FORMA_OUTPUT_USD_PER_MILLION` | Decimal USD rates for the configured model. Input and output counts come from gateway `usage.prompt_tokens` and `usage.completion_tokens`. |
| `FORMA_CACHED_USD_PER_MILLION` | A separate input rate applied only to `usage.prompt_tokens_details.cached_tokens`. If set, missing cache counts invalidate the estimate. Otherwise all input uses the base rate. |
| `FORMA_OTLP_TRACES_URL` | Exact OTLP/HTTP JSON trace receiver, typically ending in `/v1/traces`. Requires HTTPS except on loopback. No query, user information, fragments or redirects. |
| `FORMA_OTLP_TOKEN` | Optional bearer credential for the collector. Store separately from the model key. |

Unknown token counts or prices leave the corresponding totals unknown. A gateway may supply numeric `usage.cost_usd` as a separate per-request amount. A recognized zero is displayed as zero. Neither number confirms a final invoice. Use [billing reconciliation](billing-reconciliation.md) with a trace-linked export. Check the actual model version, region, unit, price effective date, credits, ancillary tools and taxes before adopting any rate.

The adapter sends a W3C `traceparent` to the model gateway and exports one root span per run and one client span per attempted stage. Export includes timing, status, available usage and cost, and aggregate evaluation counters. It excludes model names, tenant data, input fields, decisions, responses, tokens used for authentication and errors.

Both trace delivery attempts and any wait share a **two-second budget** after execution. Only HTTP 429, 502, 503 or 504 can trigger a single retry of the same spans. The adapter respects `Retry-After` in seconds or as an HTTP date, skips a retry that would exceed the budget and otherwise waits 100–199 ms when no valid delay is supplied. Cancellation stops the wait or in-flight export. The retry never repeats model calls. Redirects, other HTTP errors, ambiguous transport failures and partial acceptance receive no retry. There is no background queue.

A collector rejection, partial response or timeout leaves the result intact and is shown on the receipt. Collector acceptance cannot establish retention or indexing. Configure the gateway independently to suppress payload capture and check access and retention with the telemetry owner.

## Verify an approved deployment

Run `npm run verify:live -- --send-synthetic` in a controlled shell with runtime settings injected. This opt-in smoke check calls the server adapter through a loopback listener. It can incur **four model calls**. It prints run metadata and aggregate scores and exits unsuccessfully for invalid responses, routing misses or failed or partial trace delivery. Check each receipt in the collector and billing export. Verify the external sign-in, per-user limits, route access, cancellation and streaming independently through the actual gateway.

The automated [browser test](../tests/live-workflow.spec.ts) uses local stand-ins for the model and trace receiver. It exercises the built UI, Node adapter, scoring, rate card, import and trace correlation without external charges.
