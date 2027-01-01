# Optional live design generation

The studio defaults to a local planner. Selecting **Live agent** and submitting a brief sends the eight fields below and any supplied scenario context to the configured model service through the studio server. Each completed design uses **three potentially billable model requests**. Use synthetic requirements only. Omit client information, personal records, secrets and internal infrastructure details.

## What each pass does

1. **Architecture agent.** It proposes a scenario and a directed component graph. The four stages cover identity, data, decisions and operations. The [server adapter](../agent.mjs) checks the scenario and [graph validator](../blueprint.mjs) checks component types, connectivity and dependency order before sharing the result.
2. **Simulation agent.** It receives the validated scenario, graph and original constraints. It designs a synthetic record schema, review rule, cost driver and monitoring threshold. Only specialist components in the graph are offered as cost drivers. The server rejects references to absent components and attempts to replace the graph.
3. **Review agent.** A fresh request includes the original constraints, scenario and validated blueprint. The reviewer checks the design and simulation assumptions together and proposes a mitigation and acceptance test. The same configured model serves all three roles, so they can share blind spots.

All three calls run sequentially during one request. The browser receives one complete result. A failed pass stops the workflow and returns no partial design. The [studio](../src/Generator.tsx) uses the [local planner](../src/planner.ts) for sizing. Review the narrative against the resulting configuration and validate business outcomes separately. The server treats outputs as data. It grants no tools or deployment privileges, runs no generated code and makes no infrastructure changes.

## Configure an approved private service

**Place the server behind an authenticated private gateway before enabling live requests.** The adapter checks browser origin and limits volume. It provides no sign-in, tenant isolation or user-specific spending limits. Prevent direct access to the server. Have the gateway enforce membership, per-user and shared quotas, an approved public host and TLS. Preserve that host in `Host`, overwrite `X-Forwarded-Proto` with `https` at TLS termination and preserve the browser’s `Origin`.

Inject these settings at server start through the deployment secret manager. Keep them out of browser code, build arguments, committed files and request logs.

| Runtime variable       | Expected value                                                                                                                                                                                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FORMA_AGENT_URL`      | Exact Chat Completions URL, including its path. For example, `https://gateway.example.invalid/v1/chat/completions` illustrates the format only. HTTPS is required except on `localhost`, `127.0.0.1` and `[::1]`. Redirects, embedded credentials and fragments are rejected. |
| `FORMA_AGENT_KEY`      | A restricted server-side bearer token with an explicit spend ceiling and rotation owner.                                                                                                                                                                                      |
| `FORMA_AGENT_MODEL`    | The model ID exposed in the UI. Use a non-sensitive name of up to 120 characters.                                                                                                                                                                                             |
| `FORMA_ALLOWED_ORIGIN` | Optional exact public browser origin (for example, `https://studio.example.invalid`) when an enterprise reverse proxy rewrites the upstream `Host` header.                                                                                                                    |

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
| 429                          | Each process admits at most two active designs and twelve starts per rolling minute. Retry after one minute. Enforce limits across replicas at the gateway. |
| 502, 503, 504                | Invalid or failed provider response, disabled service or shared timeout. Each provider response is capped at 64 KiB. Errors omit upstream content.          |

The adapter writes no prompt or response logs. A failed or canceled request may still incur provider charges. Monitor counts, response codes, duration and spend without recording payloads.

## Verification

`npm test` runs the [loopback HTTP tests](../tests/agent.test.ts) with synthetic credentials. They check disabled configuration, role separation, optional context, graph integrity, evaluation domains, cost and monitoring references, error handling, deadlines and capacity limits. Before enabling the pilot, verify sign-in and access revocation, run one approved synthetic brief through the intended gateway, review all three calls in billing metadata and confirm that no payloads appear in logs.
