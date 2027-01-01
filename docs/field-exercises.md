# Incident workshops

Choose **Scenarios → Catalog → Incident workshops**. Open **Simulate → Observability** and select **Run outage**. Follow the first affected request to see where the trace stops. Restore the component and check the same request again. The recovery instructions describe evidence a real operator would need.

Each link uses the [local server](../README.md#run-locally). Start from a clean design on Azure with steady traffic, seed 42 and 200 attempts. Both passes reuse the same input records and traffic. Existing service failures do not count toward the additional failures. The monthly figures use illustrative rates for the entire design.

| Scenario | Industry | Component offline | Additional failures / 200 | FinOps driver | 30 days |
| --- | --- | --- | ---: | --- | ---: |
| [Pension contribution reconciliation](http://localhost:3000/#/lab/pension-ledger/observe) | Pensions | Source reconciliation | 190 | Usage postings / request | $235.66 |
| [Carbon aware inference scheduling](http://localhost:3000/#/lab/carbon-region/observe) | Cloud operations | Cost reconciliation | 190 | Usage postings / request | $272.56 |
| [Museum provenance search](http://localhost:3000/#/lab/museum-rights/observe) | Cultural heritage | Relationship graph | 157 | Relationship expansions / request | $234.48 |
| [Legal hold evidence search](http://localhost:3000/#/lab/hold-review/observe) | Legal services | Vector store | 157 | Scanned pages / request | $306.58 |
| [Data erasure verification](http://localhost:3000/#/lab/erasure-proof/observe) | Privacy operations | Read-only tools | 190 | Relationship expansions / request | $381.06 |
| [Wildfire relief supply planning](http://localhost:3000/#/lab/relief-depot/observe) | Emergency logistics | Ordered event log | 200 | External tool calls / request | $313.72 |
| [Semiconductor wafer yield drift](http://localhost:3000/#/lab/wafer-yield/observe) | Semiconductors | Feature service | 190 | Amortized training jobs / request | $250.33 |
| [Streetlight repair prioritization](http://localhost:3000/#/lab/streetlights/observe) | Public services | Forecast intervals | 190 | Amortized training jobs / request | $314.75 |
| [Accessible diagram descriptions](http://localhost:3000/#/lab/accessible-diagrams/observe) | Education | Layout & OCR | 190 | Scanned pages / request | $321.38 |
| [Maritime shift handover](http://localhost:3000/#/lab/marine-handover/observe) | Maritime | Speech recognition | 190 | Speech segments / request | $275.77 |
| [Research grant feedback drafting](http://localhost:3000/#/lab/grant-feedback/observe) | Higher education | Sensitive data filter | 200 | Vector queries / request | $314.69 |
| [Product recall notice drafting](http://localhost:3000/#/lab/recall-notice/observe) | Consumer goods | Result reconciliation | 186 | Matched records / request | $237.26 |

## What to check before restoring service

In **AI evals**, open **Results by check** to distinguish invalid records from failed calls. Enable **Reject invalid inputs** and repeat the experiment. The injected faults in the source data remain visible. Only the simulated response changes.

### Pension contribution reconciliation

Reconcile monthly employer deposits against the restricted payroll ledger. Give finance staff an exception list before any member balance changes.

- **Review rule** · `variance_cents_abs ≥ 1`. Hold the batch for payroll review until the variance is zero.
- **Watch** · Cost reconciliation p95 for unmatched deposits above 350 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Resume from the last balanced batch and verify that the reversal was applied once.
- **Independent acceptance test** · Replay a deposit with a changed filename and a reversed contribution. Confirm one net posting and a visible reversal.
- **Proposed business target** · Every batch reconciles to the cent or has a named exception owner before posting.

### Carbon aware inference scheduling

Schedule deferred inference jobs within a residency boundary. Compare power forecasts, regional prices and the batch completion deadline before routing.

- **Review rule** · `grid_age_min ≥ 30`. Ask operations to confirm a permitted fallback before moving the job.
- **Watch** · Cost reconciliation p95 for placement recommendation above 300 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Restore the rate snapshot and check transfer charges before releasing deferred jobs.
- **Independent acceptance test** · Expire the cheapest region’s reading and delay the next forecast beyond the deadline. Require an approved local fallback.
- **Proposed business target** · Reduce estimated emissions per completed job by 15% while meeting every residency rule and batch deadline.

### Museum provenance search

Let curators search the ownership graph and cite accession records for an exhibit. Route disputed transfers to a specialist before publishing a label.

- **Review rule** · `title_state = disputed`. Refer the disputed transfer to the collection curator before publication.
- **Watch** · Relationship graph p95 for provenance summary above 630 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Rebuild the affected relationships from signed accession records and check the missing-deed case.
- **Independent acceptance test** · Remove the middle deed from a three-owner history. Require an explicit gap and suppress restricted donor notes.
- **Proposed business target** · Every displayed ownership link cites an accessible dated record and every disputed link reaches a curator.

### Legal hold evidence search

Find private archived correspondence covered by an active hold. Cite the applicable retention policy and show conflicting scope to a legal reviewer.

- **Review rule** · `scope = conflict`. Send both notices to counsel and keep the evidence manifest on hold.
- **Watch** · Layout & OCR p95 for evidence manifest above 975 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Restore only the authorized index version and recheck the withdrawn notice before export.
- **Independent acceptance test** · Withdraw one of two overlapping notices. Keep items covered by the second notice and remove access to unrelated documents.
- **Proposed business target** · No out-of-scope document identifiers in the export and every retained item linked to an active notice.

### Data erasure verification

Trace a personal data erasure request through downstream systems. Gather completion receipts from scoped APIs and require human approval before closing the request.

- **Review rule** · `pending_receipts ≥ 1`. Keep the case open and ask the privacy lead to verify missing receipts.
- **Watch** · Ordered event log p95 for closure recommendation above 675 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Resume receipt lookup under the same request ID. Confirm the closure count did not increase during replay.
- **Independent acceptance test** · Replay a duplicate receipt while a downstream system is offline. Keep the request open until every unique destination is accounted for.
- **Proposed business target** · Every closure accounts for all in-scope copies and every legal exception has an owner.

### Wildfire relief supply planning

Help relief staff prepare a supply order proposal from live depot inventory and shelter requests during a wildfire. Require dispatcher approval for every transfer.

- **Review rule** · `snapshot_age_min ≥ 15`. Refresh the stock snapshot and ask the depot lead to confirm available units.
- **Watch** · Bounded tool calls p95 for draft supply allocation above 1650 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Replay stock events from the last confirmed sequence and check available units before accepting proposals.
- **Independent acceptance test** · Reserve the last pallet elsewhere after the proposal. Recheck availability at approval and surface the shortfall instead of issuing a duplicate.
- **Proposed business target** · No approved allocation exceeds available stock and every request has a timestamp and owner.

### Semiconductor wafer yield drift

Detect changes in wafer yield after an equipment recipe revision. Compare live sensor windows to a qualified reference lot and flag outliers for process engineers.

- **Review rule** · `yield_drop_bps ≥ 300`. Ask a process engineer to examine the chamber after a drop of 300 basis points.
- **Watch** · ML endpoint p95 for drift warning above 234 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Rebuild point-in-time features for the affected lots and compare scores with the untouched control chamber.
- **Independent acceptance test** · Shift one chamber while keeping the plant average stable. Require an alert for the affected recipe and no alert for the control chamber.
- **Proposed business target** · Detect at least 95% of confirmed excursions with fewer than two false alarms per hundred stable lots.

### Streetlight repair prioritization

Predict streetlight repairs from nightly heartbeat gaps, recent maintenance and weather. Separate a district telemetry outage from individual lamp failures.

- **Review rule** · `silent_hours ≥ 6`. Check the shared relay before recommending a fixture inspection.
- **Watch** · Event windows p95 for inspection shortlist above 128 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Restore the prediction service with the last approved feature window and compare district rankings.
- **Independent acceptance test** · Silence a relay and one independent lamp. Report the shared outage once and retain the separate inspection candidate.
- **Proposed business target** · At least 85% of recommended inspections identify a fault and each district receives a weekly coverage report.

### Accessible diagram descriptions

Draft short and long descriptions for scanned textbook charts. Compare image labels to the source table and ask a specialist to review differences before publication.

- **Review rule** · `unreadable_labels ≥ 1`. Have an accessibility editor verify unclear axis or legend text.
- **Watch** · Layout & OCR p95 for accessible chart description above 975 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Recover the label extraction service and recheck signs, axes and legend entries against the table.
- **Independent acceptance test** · Use a chart with a reversed vertical scale and a negative value. Verify both appear correctly in the long description.
- **Proposed business target** · All axis units and trend directions match the source in the reviewed sample.

### Maritime shift handover

Align authorized voice recordings and equipment images with a vessel log. Draft a time-ordered handover for the incoming officer and mark uncertain timestamps.

- **Review rule** · `offset_seconds_abs ≥ 60`. Require the watch officer to confirm the offset before pairing the evidence.
- **Watch** · Speech recognition p95 for shift evidence timeline above 1176 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Recover missing audio segments in source order and confirm the midnight offset before sign-off.
- **Independent acceptance test** · Move the camera clock two minutes forward across midnight. Keep the pair unresolved until the officer confirms the offset.
- **Proposed business target** · Every handover item links to a source timestamp and all unresolved time discrepancies receive review.

### Research grant feedback drafting

Draft applicant feedback from confidential panel comments and approved rubric scores. Preserve disagreements and remove reviewer identities before release.

- **Review rule** · `score_spread ≥ 3`. Ask the chair to verify that dissenting views survived the draft.
- **Watch** · Vector store p95 for applicant feedback draft above 832 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Reprocess the affected comments through the privacy filter and verify the affiliation stays hidden.
- **Independent acceptance test** · Include conflicting scores and a distinctive affiliation in the notes. Preserve the disagreement while withholding the affiliation.
- **Proposed business target** · Every released observation maps to the rubric and no reviewer identity appears in the draft.

### Product recall notice drafting

Draft multilingual recall notices from approved batch identifiers and a signed remedy. Verify regional wording and route exceptions to a human editor before any channel release.

- **Review rule** · `lot_check = mismatch`. Withhold the draft and verify every lot against the signed recall register.
- **Watch** · Result reconciliation p95 for regional notice drafts above 918 ms. Check the affected request even when this signal has no samples.
- **Recovery** · Reconcile the exact lot set for each locale before releasing a corrected draft.
- **Independent acceptance test** · Supply two nonconsecutive lots with a shared prefix. Verify exact identifiers and exclude the lot in between in every language.
- **Proposed business target** · All affected lots and remedy instructions are preserved across every reviewed locale.

The outage comparison covers service availability. It cannot establish business correctness, queue recovery time or provider charges. Validate those separately with the people responsible for each workflow.
