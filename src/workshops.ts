import type { Blueprint } from '../blueprint.mjs'
import type { Scenario } from './catalog'

// These thresholds are workshop assumptions. Keep policy and the incident exercise
// next to the business brief. The planner still infers the graph from requirements.
type Workshop = Scenario & {
  rule: Blueprint['evaluation']
  incident: { node: string; recovery: string }
}
const threshold = (
  name: string,
  operator: 'lte' | 'gte',
  value: number,
  action: string,
): Workshop['rule'] => ({ name, field: 'measure', operator, value, action })
const exception = (name: string, value: string, action: string): Workshop['rule'] => ({
  name,
  field: 'category',
  operator: 'equals',
  value,
  action,
})

export const workshops: Workshop[] = [
  {
    id: 'pension-ledger',
    title: 'Pension contribution reconciliation',
    industry: 'Pensions',
    family: 'Platform',
    level: 'Advanced',
    brief:
      'Reconcile monthly employer deposits against the restricted payroll ledger. Give finance staff an exception list before any member balance changes.',
    users: 420,
    requests: 18,
    latency: 3500,
    budget: 1200,
    source: 'Payroll and deposit batches',
    action: 'Unmatched deposits',
    metric: 'Every batch reconciles to the cent or has a named exception owner before posting',
    risk: 'A corrected file can repeat a deposit under a new filename.',
    test: 'Replay a deposit with a changed filename and a reversed contribution. Confirm one net posting and a visible reversal.',
    stages: [
      'Scope payroll access by plan and pay period. Replace member numbers with plan-local references.',
      'Normalize currency and signs, match settlement references and retain the original amount in minor units.',
      'Pair reversals before computing absolute variance. Ask the payroll reviewer to clear any nonzero difference.',
      'Balance posted, held and reversed amounts against the bank total. Track exceptions by age and cost per settled batch.',
    ],
    rule: threshold(
      'Unbalanced contribution',
      'gte',
      1,
      'Hold the batch for payroll review until the variance is zero.',
    ),
    incident: {
      node: 'reconcile',
      recovery: 'Resume from the last balanced batch and verify that the reversal was applied once.',
    },
  },
  {
    id: 'carbon-region',
    title: 'Carbon aware inference scheduling',
    industry: 'Cloud operations',
    family: 'Platform',
    level: 'Advanced',
    brief:
      'Schedule deferred inference jobs within a residency boundary. Compare power forecasts, regional prices and the batch completion deadline before routing.',
    users: 360,
    requests: 32,
    latency: 3000,
    budget: 1800,
    source: 'Regional grid and rate feeds',
    action: 'Placement recommendation',
    metric:
      'Reduce estimated emissions per completed job by 15% while meeting every residency rule and batch deadline',
    risk: 'An old grid reading can make a high-emission window look attractive.',
    test: 'Expire the cheapest region’s reading and delay the next forecast beyond the deadline. Require an approved local fallback.',
    stages: [
      'Accept a job class, allowed regions, deadline and expected accelerator time. Exclude restricted locations first.',
      'Join timestamped carbon intensity and energy estimates to the same region and billing interval.',
      'Rank feasible windows by estimated grams of CO2e, then by total compute and transfer charges.',
      'Compare forecast emissions with metered energy on completed jobs. Report late and unplaced jobs separately.',
    ],
    rule: threshold(
      'Stale grid reading',
      'gte',
      30,
      'Ask operations to confirm a permitted fallback before moving the job.',
    ),
    incident: {
      node: 'ledger',
      recovery: 'Restore the rate snapshot and check transfer charges before releasing deferred jobs.',
    },
  },
  {
    id: 'museum-rights',
    title: 'Museum provenance search',
    industry: 'Cultural heritage',
    family: 'RAG',
    level: 'Intermediate',
    brief:
      'Let curators search the ownership graph and cite accession records for an exhibit. Route disputed transfers to a specialist before publishing a label.',
    users: 240,
    requests: 12,
    latency: 3500,
    budget: 950,
    source: 'Accession register',
    action: 'Provenance summary',
    metric:
      'Every displayed ownership link cites an accessible dated record and every disputed link reaches a curator',
    risk: 'A plausible chain can hide a gap between two owners or expose a donor restriction.',
    test: 'Remove the middle deed from a three-owner history. Require an explicit gap and suppress restricted donor notes.',
    stages: [
      'Verify collection and exhibition permissions for this curator. Keep donor identities outside the search query.',
      'Resolve catalog aliases and connect dated transfers to accession documents. Preserve contradictory edges.',
      'Retrieve a path with a citation per edge. Mark unknown periods and withhold disputed transfers for review.',
      'Check citations against the current register before display. Track incomplete paths and graph lookups per approved label.',
    ],
    rule: exception(
      'Disputed title',
      'disputed',
      'Refer the disputed transfer to the collection curator before publication.',
    ),
    incident: {
      node: 'graph',
      recovery:
        'Rebuild the affected relationships from signed accession records and check the missing-deed case.',
    },
  },
  {
    id: 'hold-review',
    title: 'Legal hold evidence search',
    industry: 'Legal services',
    family: 'RAG',
    level: 'Advanced',
    brief:
      'Find private archived correspondence covered by an active hold. Cite the applicable retention policy and show conflicting scope to a legal reviewer.',
    users: 690,
    requests: 14,
    latency: 3900,
    budget: 1700,
    source: 'Hold notices and correspondence',
    action: 'Evidence manifest',
    metric:
      'No out-of-scope document identifiers in the export and every retained item linked to an active notice',
    risk: 'A superseded notice can broaden discovery beyond the permitted custodian list.',
    test: 'Withdraw one of two overlapping notices. Keep items covered by the second notice and remove access to unrelated documents.',
    stages: [
      'Authenticate the matter team and resolve an approved custodian list for the review date.',
      'Filter the archive by matter, time and privilege before indexing. Preserve immutable evidence identifiers.',
      'Retrieve applicable notice sections and record why each item is in scope. Defer contradictory instructions to counsel.',
      'Recheck access before export. Reconcile manifest counts against the authorized set and measure review effort per matter.',
    ],
    rule: exception(
      'Conflicting notices',
      'conflict',
      'Send both notices to counsel and keep the evidence manifest on hold.',
    ),
    incident: {
      node: 'vector',
      recovery: 'Restore only the authorized index version and recheck the withdrawn notice before export.',
    },
  },
  {
    id: 'erasure-proof',
    title: 'Data erasure verification',
    industry: 'Privacy operations',
    family: 'Agents',
    level: 'Advanced',
    brief:
      'Trace a personal data erasure request through downstream systems. Gather completion receipts from scoped APIs and require human approval before closing the request.',
    users: 800,
    requests: 9,
    latency: 4500,
    budget: 1400,
    source: 'Lineage and erasure receipts',
    action: 'Closure recommendation',
    metric: 'Every closure accounts for all in-scope copies and every legal exception has an owner',
    risk: 'A successful primary deletion can hide delayed replicas or a retention exception.',
    test: 'Replay a duplicate receipt while a downstream system is offline. Keep the request open until every unique destination is accounted for.',
    stages: [
      'Verify the case worker and a pseudonymous request reference. Separate authorized exceptions from pending destinations.',
      'Freeze the destination list at a lineage revision and pair each receipt with the destination and request ID.',
      'Use read-only status tools to identify overdue copies. Ask a privacy reviewer to clear outstanding evidence.',
      'Recheck new destinations at closure. Record missing receipts and tool calls per resolved request without retaining source content.',
    ],
    rule: threshold(
      'Outstanding destinations',
      'gte',
      1,
      'Keep the case open and ask the privacy lead to verify missing receipts.',
    ),
    incident: {
      node: 'tool',
      recovery:
        'Resume receipt lookup under the same request ID. Confirm the closure count did not increase during replay.',
    },
  },
  {
    id: 'relief-depot',
    title: 'Wildfire relief supply planning',
    industry: 'Emergency logistics',
    family: 'Agents',
    level: 'Advanced',
    brief:
      'Help relief staff prepare a supply order proposal from live depot inventory and shelter requests during a wildfire. Require dispatcher approval for every transfer.',
    users: 180,
    requests: 28,
    latency: 5500,
    budget: 1350,
    source: 'Depot stock and shelter requests',
    action: 'Draft supply allocation',
    metric: 'No approved allocation exceeds available stock and every request has a timestamp and owner',
    risk: 'Two coordinators can allocate the same pallet against different inventory snapshots.',
    test: 'Reserve the last pallet elsewhere after the proposal. Recheck availability at approval and surface the shortfall instead of issuing a duplicate.',
    stages: [
      'Verify depot scope and request ownership. Use aggregate shelter demand without resident details.',
      'Join stock, holds and last confirmed counts. Preserve the snapshot timestamp for each depot.',
      'Compare feasible quantities in read-only tools and identify shortages. Dispatchers retain authority over physical transfers.',
      'Match approved requests to dispatch receipts. Track expired holds and tool calls per accepted order.',
    ],
    rule: threshold(
      'Stale depot count',
      'gte',
      15,
      'Refresh the stock snapshot and ask the depot lead to confirm available units.',
    ),
    incident: {
      node: 'stream',
      recovery:
        'Replay stock events from the last confirmed sequence and check available units before accepting proposals.',
    },
  },
  {
    id: 'wafer-yield',
    title: 'Semiconductor wafer yield drift',
    industry: 'Semiconductors',
    family: 'ML',
    level: 'Advanced',
    brief:
      'Detect changes in wafer yield after an equipment recipe revision. Compare live sensor windows to a qualified reference lot and flag outliers for process engineers.',
    users: 620,
    requests: 75,
    latency: 360,
    budget: 1400,
    source: 'Lot measurements and recipe IDs',
    action: 'Drift warning',
    metric:
      'Detect at least 95% of confirmed excursions with fewer than two false alarms per hundred stable lots',
    risk: 'Pooling measurements from different recipes can obscure a small but persistent excursion.',
    test: 'Shift one chamber while keeping the plant average stable. Require an alert for the affected recipe and no alert for the control chamber.',
    stages: [
      'Resolve equipment and recipe revision from signed lot metadata. Block records with unknown units.',
      'Build point-in-time features by chamber and recipe. Keep final yield labels outside the prediction window.',
      'Score deviation against a matched baseline and refer material shifts for engineering review.',
      'Backtest on later lots, measure false alarms per recipe and monitor scoring cost per thousand wafers.',
    ],
    rule: threshold(
      'Yield shift',
      'gte',
      300,
      'Ask a process engineer to examine the chamber after a drop of 300 basis points.',
    ),
    incident: {
      node: 'feature',
      recovery:
        'Rebuild point-in-time features for the affected lots and compare scores with the untouched control chamber.',
    },
  },
  {
    id: 'streetlights',
    title: 'Streetlight repair prioritization',
    industry: 'Public services',
    family: 'ML',
    level: 'Intermediate',
    brief:
      'Predict streetlight repairs from nightly heartbeat gaps, recent maintenance and weather. Separate a district telemetry outage from individual lamp failures.',
    users: 2800,
    requests: 18,
    latency: 850,
    budget: 1550,
    source: 'Lamp heartbeat history',
    action: 'Inspection shortlist',
    metric:
      'At least 85% of recommended inspections identify a fault and each district receives a weekly coverage report',
    risk: 'A disconnected neighborhood relay can make hundreds of working lamps appear broken.',
    test: 'Silence a relay and one independent lamp. Report the shared outage once and retain the separate inspection candidate.',
    stages: [
      'Register fixtures by district, installation date and upstream relay. Restrict dispatch notes to authorized crews.',
      'Align maintenance windows with local time and group correlated heartbeat gaps before calculating features.',
      'Estimate the probability of a lamp fault and flag long gaps for a crew lead to check before dispatch.',
      'Join inspection outcomes to predictions, monitor precision by district and report truck visits per confirmed repair.',
    ],
    rule: threshold(
      'Extended signal gap',
      'gte',
      6,
      'Check the shared relay before recommending a fixture inspection.',
    ),
    incident: {
      node: 'forecast',
      recovery:
        'Restore the prediction service with the last approved feature window and compare district rankings.',
    },
  },
  {
    id: 'accessible-diagrams',
    title: 'Accessible diagram descriptions',
    industry: 'Education',
    family: 'Multimodal',
    level: 'Intermediate',
    brief:
      'Draft short and long descriptions for scanned textbook charts. Compare image labels to the source table and ask a specialist to review differences before publication.',
    users: 330,
    requests: 27,
    latency: 3900,
    budget: 1300,
    source: 'Chart images and source tables',
    action: 'Accessible chart description',
    metric: 'All axis units and trend directions match the source in the reviewed sample',
    risk: 'A reversed axis or a missing minus sign can invert the meaning of a chart.',
    test: 'Use a chart with a reversed vertical scale and a negative value. Verify both appear correctly in the long description.',
    stages: [
      'Check reuse rights, language and the learner’s preferred format before opening the chapter.',
      'Read tick labels and legend entries with coordinates, then join them to the corresponding table rows.',
      'Describe direction and exceptions using only supported values. Escalate unresolved labels to the accessibility editor.',
      'Compare the published description with a screen reader transcript. Track edits and scanned pages per accepted chart.',
    ],
    rule: threshold(
      'Unresolved labels',
      'gte',
      1,
      'Have an accessibility editor verify unclear axis or legend text.',
    ),
    incident: {
      node: 'ocr',
      recovery:
        'Recover the label extraction service and recheck signs, axes and legend entries against the table.',
    },
  },
  {
    id: 'marine-handover',
    title: 'Maritime shift handover',
    industry: 'Maritime',
    family: 'Multimodal',
    level: 'Advanced',
    brief:
      'Align authorized voice recordings and equipment images with a vessel log. Draft a time-ordered handover for the incoming officer and mark uncertain timestamps.',
    users: 650,
    requests: 8,
    latency: 4200,
    budget: 1200,
    source: 'Voice notes and deck images',
    action: 'Shift evidence timeline',
    metric:
      'Every handover item links to a source timestamp and all unresolved time discrepancies receive review',
    risk: 'A clock offset can attach a photograph to the wrong event when a shift crosses midnight.',
    test: 'Move the camera clock two minutes forward across midnight. Keep the pair unresolved until the officer confirms the offset.',
    stages: [
      'Verify recording consent, vessel identity and shift permissions. Keep crew details out of the draft.',
      'Transcribe notes and align images in UTC while retaining device time, offset and confidence.',
      'Attach evidence to each proposed event. Leave uncertain pairings unresolved for an officer.',
      'Compare the draft to the signed watch log. Measure timestamp corrections and transcription cost per handover.',
    ],
    rule: threshold(
      'Device clock disagreement',
      'gte',
      60,
      'Require the watch officer to confirm the offset before pairing the evidence.',
    ),
    incident: {
      node: 'transcribe',
      recovery:
        'Recover missing audio segments in source order and confirm the midnight offset before sign-off.',
    },
  },
  {
    id: 'grant-feedback',
    title: 'Research grant feedback drafting',
    industry: 'Higher education',
    family: 'Generative AI',
    level: 'Intermediate',
    brief:
      'Draft applicant feedback from confidential panel comments and approved rubric scores. Preserve disagreements and remove reviewer identities before release.',
    users: 460,
    requests: 11,
    latency: 5200,
    budget: 1100,
    source: 'Panel notes and rubric',
    action: 'Applicant feedback draft',
    metric: 'Every released observation maps to the rubric and no reviewer identity appears in the draft',
    risk: 'A rare affiliation in a free-text comment can identify a panel member despite name removal.',
    test: 'Include conflicting scores and a distinctive affiliation in the notes. Preserve the disagreement while withholding the affiliation.',
    stages: [
      'Limit the drafting session to one application and its approved feedback audience.',
      'Mask identifiers and affiliations, separate reviewer-only notes and preserve rubric references.',
      'Draft a paragraph per criterion. Refer unresolved contradictions to the panel chair without proposing an award.',
      'Sample released feedback for unsupported claims and reidentification clues. Compare revision effort and generation spend per application.',
    ],
    rule: threshold(
      'Panel score spread',
      'gte',
      3,
      'Ask the chair to verify that dissenting views survived the draft.',
    ),
    incident: {
      node: 'redact',
      recovery:
        'Reprocess the affected comments through the privacy filter and verify the affiliation stays hidden.',
    },
  },
  {
    id: 'recall-notice',
    title: 'Product recall notice drafting',
    industry: 'Consumer goods',
    family: 'Generative AI',
    level: 'Advanced',
    brief:
      'Draft multilingual recall notices from approved batch identifiers and a signed remedy. Verify regional wording and route exceptions to a human editor before any channel release.',
    users: 120,
    requests: 16,
    latency: 5100,
    budget: 1150,
    source: 'Approved recall register',
    action: 'Regional notice drafts',
    metric: 'All affected lots and remedy instructions are preserved across every reviewed locale',
    risk: 'A generated range can accidentally include unaffected lots between two nonconsecutive identifiers.',
    test: 'Supply two nonconsecutive lots with a shared prefix. Verify exact identifiers and exclude the lot in between in every language.',
    stages: [
      'Lock the notice to one signed revision, product family and set of countries.',
      'Preserve lot identifiers and remedy codes as immutable fields. Load authorized regional terminology.',
      'Draft each locale separately and compare the extracted identifiers to the approved set. Hold discrepancies for review.',
      'Obtain editorial sign-off before distribution. Measure corrections and total generation cost per approved locale.',
    ],
    rule: exception(
      'Lot identifier mismatch',
      'mismatch',
      'Withhold the draft and verify every lot against the signed recall register.',
    ),
    incident: {
      node: 'reconcile',
      recovery: 'Reconcile the exact lot set for each locale before releasing a corrected draft.',
    },
  },
]

const byId = new Map(workshops.map((s) => [s.id, s]))
export function workshopFor(s: Scenario) {
  const item = byId.get(s.id)
  return item?.brief === s.brief ? item : undefined
}
