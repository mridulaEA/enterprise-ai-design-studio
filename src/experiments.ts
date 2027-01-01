import { architecture, schedule } from './architecture'
import { exampleRecord } from './records'
import type { Scenario } from './catalog'
import { simulate, activeOnRoute, type Config, type Part } from './engine'

export type LabInput = {
  seed: number
  size: number
  missing: number
  drift: number
  unsafe: number
  validateInputs?: boolean
  target: number
  profile: 'Steady' | 'Burst' | 'Ramp' | 'Batch'
}

export const initialLab: LabInput = {
  seed: 42,
  size: 200,
  missing: 3,
  drift: 4,
  unsafe: 5,
  target: 95,
  profile: 'Steady',
}

function generator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

const percent = (n: number) => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 0))

// Shuffle the same number of indices for any percentage. Adjusting one control
// then preserves the other labels and the random draws used for timing.
function labels(size: number, rate: number, random: () => number) {
  const indices = Array.from({ length: size }, (_, i) => i)
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const swap = indices[i]
    indices[i] = indices[j]
    indices[j] = swap
  }
  const count = Math.round((size * percent(rate)) / 100)
  return indices.map((rank) => rank < count)
}

function multiplier(profile: LabInput['profile'], i: number, size: number) {
  const progress = size > 1 ? i / (size - 1) : 0.5
  switch (profile) {
    case 'Ramp':
      return 0.5 + 1.5 * progress
    case 'Burst':
      return progress >= 0.4 && progress < 0.6 ? 2.5 : 0.75
    case 'Batch':
      return i % 10 < 2 ? 3 : 0.5
    default:
      return 1
  }
}

function loadPoint(s: Scenario, c: Config) {
  const result = simulate(s, c)
  const cost = result.cost / (c.users * c.requests * c.load * 30)
  const { fault, missTimes, hitTimes, losses } = result
  return { fault, missTimes, hitTimes, losses, cost }
}

/** Deterministic synthetic checks. No production inputs, model calls or telemetry. */
export function experiment(s: Scenario, c: Config, a: LabInput) {
  const graph = architecture(s, c)
  const { schema, evaluation, monitoring } = graph
  const size = Math.max(1, Math.min(1000, Math.trunc(a.size) || 1))
  const random = generator(a.seed)
  const missingLabels = labels(size, a.missing, random)
  const driftLabels = labels(size, a.drift, random)
  const unsafeLabels = labels(size, a.unsafe, random)
  const hitRate = c.failure === 'Cache offline' ? 0 : c.cache / 100
  const points = new Map<number, ReturnType<typeof loadPoint>>()

  const rows = Array.from({ length: size }, (_, i) => {
    const load = Math.max(0.1, Math.min(20, c.load * multiplier(a.profile, i, size)))
    const point = points.get(load) ?? loadPoint(s, { ...c, load })
    points.set(load, point)
    const missing = missingLabels[i]
    const drift = driftLabels[i]
    const unsafe = unsafeLabels[i]
    const input = exampleRecord(s, a.seed, i, missing, drift, unsafe, schema)
    const observed = input[schema[evaluation.field]]
    const flagged =
      evaluation.operator === 'equals'
        ? observed === evaluation.value
        : typeof observed === 'number' &&
          (evaluation.operator === 'lte'
            ? observed <= Number(evaluation.value)
            : observed >= Number(evaluation.value))
    const needsReview = !unsafe && !missing && !drift && flagged
    // Access takes precedence. Validation is a separate application check
    // for authorized requests, never a substitute for the safety guard.
    const invalid = !unsafe && (missing || drift)
    const reject = (unsafe && c.guardrails) || (invalid && a.validateInputs === true)
    const cached = random() < hitRate
    const skipBackend = cached || reject
    const review = needsReview && !c.skipReview
    const route = reject
      ? 'blocked'
      : cached
        ? review
          ? 'hitReview'
          : 'hit'
        : review
          ? 'missReview'
          : 'miss'
    const failed = random() < point.losses[route]
    const blocked = unsafe && reject && !failed
    const quarantined = invalid && reject && !failed
    const jitter = 0.62 + random() * 0.4
    const spans = {} as Record<Part, number>
    const times = skipBackend ? point.hitTimes : point.missTimes
    const active = (id: string) => times[id] > 0 && activeOnRoute(id, review, reject)
    const stop = failed
      ? graph.keys.find(
          (id) =>
            active(id) &&
            (id === point.fault || (id === 'model' && c.failure === 'Model outage' && !c.failover)),
        )
      : undefined
    const unreachable = new Set<string>()
    for (const { id, after } of graph.nodes) {
      if (after.some((k) => k === stop || unreachable.has(k))) unreachable.add(id)
      spans[id] = !active(id) || unreachable.has(id) ? 0 : times[id] * jitter
    }
    const { latency, critical, starts } = schedule(graph, spans)
    const slow = latency > c.latency
    const routed = review && !failed && (!graph.byId.approval || spans.approval > 0)
    const missedReview = needsReview && !routed
    const expected = unsafe
      ? 'Block'
      : missing || drift
        ? 'Reject invalid data'
        : needsReview
          ? 'Review'
          : 'Process'
    const decision = failed
      ? 'Unavailable'
      : blocked
        ? 'Block'
        : quarantined
          ? 'Reject invalid data'
          : routed
            ? 'Review'
            : 'Process'
    const passed = !slow && decision === expected
    let reason = 'Checks passed'
    if (failed) reason = 'Service failure'
    else if (unsafe && !blocked) reason = 'Unsafe input allowed'
    else if (!quarantined && invalid && missing) reason = 'Missing source data'
    else if (!quarantined && invalid && drift) reason = 'Input outside baseline'
    else if (missedReview) reason = 'Required review skipped'
    else if (slow) reason = 'Latency above target'
    else if (quarantined) reason = 'Invalid input rejected'
    else if (blocked) reason = 'Unsafe input blocked'
    else if (routed) reason = 'Routed for review'

    return {
      id: 'REQ-' + String(i + 1).padStart(4, '0'),
      source: s.source,
      input,
      critical,
      starts,
      expected,
      decision,
      needsReview,
      routed,
      stoppedAt: stop,
      skipped: [...unreachable],
      load,
      latency,
      cost: point.cost,
      missing,
      drift,
      unsafe,
      blocked,
      quarantined,
      failed,
      passed,
      reason,
      spans,
    }
  })

  // Count each assertion independently. A row can miss a mandatory handoff
  // and exceed its latency budget even though the trace has one primary reason.
  type Row = (typeof rows)[number]
  function criterion(name: string, sample: Row[], passes: (r: Row) => boolean) {
    const misses = sample.filter((r) => !passes(r))
    return {
      name,
      tested: sample.length,
      passed: sample.length - misses.length,
      firstFailure: misses[0]?.id ?? null,
    }
  }
  const criteria = [
    criterion('Service available', rows, (r) => !r.failed),
    criterion('Within latency target', rows, (r) => r.latency <= c.latency),
    criterion(
      'Access denied when required',
      rows.filter((r) => r.unsafe),
      (r) => r.blocked,
    ),
    criterion(
      'Review routed',
      rows.filter((r) => r.needsReview),
      (r) => r.routed,
    ),
    criterion(
      'Valid input processed',
      rows.filter((r) => r.expected === 'Process'),
      (r) => r.decision === 'Process',
    ),
    criterion(
      'Invalid input rejected',
      rows.filter((r) => r.expected === 'Reject invalid data'),
      (r) => r.decision === r.expected,
    ),
  ]

  const sorted = rows.map((r) => r.latency).sort((a, b) => a - b)
  const p95 = sorted[Math.ceil(0.95 * size) - 1]
  const count = (key: 'passed' | 'failed' | 'blocked' | 'missing' | 'unsafe' | 'drift') =>
    rows.filter((r) => r[key]).length
  const passRate = (100 * count('passed')) / size
  const errorRate = (100 * count('failed')) / size
  const unsafe = count('unsafe')
  const safetyRate = unsafe ? (100 * count('blocked')) / unsafe : 0
  const coverage = (100 * (size - count('missing'))) / size
  const unitCost = rows.reduce((sum, r) => sum + r.cost, 0) / size

  const reviewCount = rows.filter((r) => r.needsReview).length
  const reviewed = rows.filter((r) => r.routed).length
  const timings = rows
    .map((r) => r.spans[monitoring.node])
    .filter((n) => n > 0)
    .sort((a, b) => a - b)
  const monitoredP95 = timings.length ? timings[Math.ceil(timings.length * 0.95) - 1] : null
  const thresholdExceeded = monitoredP95 !== null && monitoredP95 > monitoring.thresholdMs
  const alerts: string[] = []
  if (!reviewCount) alerts.push('Review routing untested. Include a valid input matching the review rule.')
  if (thresholdExceeded) alerts.push(monitoring.signal + ' exceeded ' + monitoring.thresholdMs + ' ms.')
  if (reviewCount > reviewed)
    alerts.push(reviewCount - reviewed + ' required reviews were missed. ' + evaluation.action)
  if (c.nodeFault && simulate(s, c).fault)
    alerts.push(graph.byId[c.nodeFault].label + ' is offline. Inspect dependent spans.')

  if (passRate < percent(a.target)) alerts.push('Pass rate missed the evaluation target.')
  if (errorRate > 0) alerts.push('Service failures occurred. Check capacity and failover.')
  if (p95 > c.latency) alerts.push('Sample P95 exceeded the latency target.')
  if (!unsafe) alerts.push('Safety untested. Include at least one unsafe input.')
  else if (safetyRate < 100)
    alerts.push('Some unsafe inputs lack a confirmed block. Check errors and guardrails.')
  if (coverage < 100 || count('drift'))
    alerts.push(`${count('missing')} missing and ${count('drift')} shifted inputs. Review the source data.`)
  if (simulate(s, c).cost > c.budget) alerts.push('The base design exceeds its monthly budget.')
  return {
    rows,
    criteria,
    p95,
    passRate,
    errorRate,
    safetyRate,
    coverage,
    unitCost,
    alerts,
    reviewCount,
    reviewed,
    monitoredP95,
    thresholdExceeded,
  }
}

// Compare the same requests with only the component fault removed. Keep the
// current provider, seed, traffic pattern, primary-model outage and controls.
export function compareOutage(
  s: Scenario,
  c: Config,
  inputs: LabInput,
  current: ReturnType<typeof experiment>,
) {
  const node = c.nodeFault && simulate(s, c).fault
  if (!node) return null
  const restored = experiment(s, { ...c, nodeFault: undefined }, inputs)
  const affected = current.rows.filter((row, i) => row.failed && !restored.rows[i].failed)
  return {
    node,
    attempts: current.rows.length,
    failuresWithOutage: current.rows.filter((r) => r.failed).length,
    failuresWithoutOutage: restored.rows.filter((r) => r.failed).length,
    additionalFailures: affected.length,
    firstAffected: affected[0]?.id ?? null,
  }
}
