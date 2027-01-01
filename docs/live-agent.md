# Optional live design generation

The studio defaults to a local planner. Selecting **Live agent** and submitting a brief sends the eight fields below to the configured model service through the studio server. A successful design uses **two billable model requests**. Use synthetic requirements only. Omit client information, personal records, secrets and internal infrastructure details.

## What each pass does

1. The architecture agent proposes a scenario with four stages covering identity, data, decisions and operations. The [server adapter](../agent.mjs) validates the JSON fields and their lengths.
2. A reviewer receives the validated draft and original constraints in a separate request. Its role is to identify a gap, mitigation and acceptance test. The same configured model serves both roles, so they can share blind spots.
3. The [studio](../src/Generator.tsx) combines the reviewed narrative with the [local planner’s](../src/planner.ts) sizing and cost comparison. The user can inspect the result before adding it to the browser’s design library. Model output has no tools or deployment privileges.

Both passes run during the request. The browser receives one complete result. A failure of either pass discards the draft. The user may still choose local planning. An architect should reconcile the narrative with the displayed model and deployment settings, verify supplier availability and validate the business test separately.

## Configure an approved private service

**Place the server behind an authenticated private gateway before enabling live requests.** The adapter checks browser origin and limits volume. It provides no sign-in, tenant isolation or user-specific spending limits. Prevent direct access to the server. Have the gateway enforce membership, per-user and shared quotas, an approved public host and TLS. Preserve that host in `Host`, overwrite `X-Forwarded-Proto` with `https` at TLS termination and preserve the browser’s `Origin`.

Inject these settings at server start through the deployment secret manager. Keep them out of browser code, build arguments, committed files and request logs.

| Runtime variable | Expected value |
| --- | --- |
| `FORMA_AGENT_URL` | Exact Chat Completions URL, including its path. For example, `https://gateway.example.invalid/v1/chat/completions` illustrates the format only. HTTPS is required except on `localhost`, `127.0.0.1` and `[::1]`. Redirects, embedded credentials and fragments are rejected. |
| `FORMA_AGENT_KEY` | A restricted server-side bearer token with an explicit spend ceiling and rotation owner. |
| `FORMA_AGENT_MODEL` | The model ID exposed in the UI. Use a non-sensitive name of up to 120 characters. |

Use an OpenAI-compatible gateway supporting system and user messages, JSON object response mode, `max_tokens` and a non-streaming `choices[0].message.content` string. The draft allows 1,800 generated tokens and the review allows 500. Ensure the endpoint can serve both within 45 seconds. Check its data location, retention and logging terms. Restrict server egress to that approved endpoint. Disable prompt and response capture in infrastructure logs.

Build with `npm ci` and `npm run build`, then run `npm start` with the runtime settings. The static build alone cannot serve this API. To disable generation, remove the key and restart. Missing or invalid settings disable both model calls.

## HTTP contract

**GET `/api/design`** returns `{"available":false,"model":""}` when disabled. An enabled response contains `available: true` and the configured model ID. This checks configuration only. It makes no model call, tests no credentials and discloses no endpoint.

**POST `/api/design`** accepts same-origin, uncompressed UTF-8 JSON. The request must contain exactly these fields.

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

Success returns a `scenario` object and `review` string. Scenario keys are `title`, `brief`, `source`, `action`, `metric`, `risk`, `test` and `stages`. Limits are 100 characters for title, 600 for brief, 120 each for source and action, 360 each for metric, risk and test, and 600 per stage across exactly four stages. Review text is limited to 900 characters.

| Status | Meaning |
| --- | --- |
| 400, 403, 405, 408, 413, 415 | Invalid input, origin, method, upload time, size or content type. The upload limit is 16 KiB and eight seconds. |
| 429 | Each process admits at most two active designs and twelve starts per rolling minute. Retry after one minute. Enforce limits across replicas at the gateway. |
| 502, 503, 504 | Invalid or failed provider response, disabled service or shared timeout. Each provider response is capped at 64 KiB. Errors omit upstream content. |

The adapter writes no prompt or response logs. A failed or canceled request may still incur provider charges. Monitor counts, response codes, duration and spend without recording payloads.

## Verification

`npm test` runs the [loopback HTTP tests](../tests/agent.test.ts) with synthetic credentials. They check disabled configuration, role separation, input and output validation, error handling, deadlines and capacity limits. Before enabling the pilot, verify sign-in and access revocation, run one approved synthetic brief through the intended gateway, review both model calls in billing metadata and confirm that no payloads appear in logs.
