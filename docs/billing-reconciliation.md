# Match a live run to billing lines

Use **Import billing JSON** on a run with a trace ID. The [local importer](../src/Reconciliation.tsx) compares the estimated cost for that trace with charges in a normalized file. It reads no billing account, sends no data and changes no prices. The [monthly simulator estimate](model.md) covers a different workload and period.

## Prepare a statement

1. Obtain final charges and their matching trace IDs from an authorized billing or gateway export. If charges cannot be linked to individual traces, leave reconciliation unavailable. A monthly invoice alone cannot establish the cost of one run.
2. Produce a UTF-8 JSON file using the format below. Use opaque, unique line identifiers. Remove names, tenant IDs, prompts, credentials, account references and unrelated fields. Keep model charges distinct from estimated reserves, repeated callbacks or subtotal rows.
3. Open **Billing file format** to see an example for the displayed trace. Select the normalized file. Review the number of matched lines and confirm all expected charges are present. Each import replaces the previous result.

This invented example has two lines for one trace and one unrelated charge.

```json
{
  "version": 1,
  "currency": "USD",
  "lines": [
    { "traceId": "1234567890abcdef1234567890abcdef", "lineId": "charge-01", "amountUsd": 0.0012 },
    { "traceId": "1234567890abcdef1234567890abcdef", "lineId": "charge-02", "amountUsd": 0.00045 },
    { "traceId": "11111111111111111111111111111111", "lineId": "charge-03", "amountUsd": 0.03 }
  ]
}
```

For the first trace the reconciled total is **$0.00165**. With an estimate of $0.0015, the variance is **+$0.00015**. Positive values mean the imported charges exceed the estimate. A missing estimate leaves variance unavailable. A zero charge is valid. No matching rows produces an error.

## Validation and limits

| Item | Accepted values |
| --- | --- |
| Statement | Version 1, uppercase USD, 1–1,000 lines, up to 256 KiB. Use only the fields shown. |
| Trace ID | Exactly 32 lowercase hexadecimal characters. All zeroes are reserved. Matches are exact. |
| Line ID | 1–96 ASCII characters beginning with a letter or digit. Later characters can also include a period, underscore, colon or hyphen. IDs are case-sensitive and unique across the entire file. |
| Amount | A nonnegative JSON number in USD with up to nine fractional places. Each line and the selected trace’s sum are limited to $1,000,000. Negative adjustments and currency conversion need separate reconciliation. |

The importer validates all lines, including those for other traces. One invalid line or duplicate line ID rejects the statement. It sums integer billionths of a dollar to preserve sub-cent amounts. The selected trace’s count and total remain in the current view until cleared, replaced, unmounted or the trace changes. The application does not write the statement or its totals to browser storage.

## Interpret differences

The [run meter](../telemetry.mjs) can provide a rate-based estimate and a separate amount reported by a gateway. Neither proves invoice settlement. The imported total depends on the supplied file. A trace match cannot authenticate the file, identify duplicates with different IDs, or detect omitted charges. Verify the billing period, token categories, cache discounts, retries, fees, rounding and completeness with the billing owner before using the result for accounting.

Run `node_modules/.bin/tsx --test tests/reconciliation.test.ts` from the project root for [local validation tests](../tests/reconciliation.test.ts).
