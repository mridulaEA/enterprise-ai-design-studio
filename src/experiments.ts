import { exampleRecord } from './records'
import type { Scenario } from './catalog'
import { simulate, type Config, type Part } from './engine'

export type LabInput = {
  seed: number
  size: number
  missing: number
  drift: number
  unsafe: number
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

function loadPoint(s: Scenario, c: Config, hitRate: number) {
  const result = simulate(s, c)
  const parts = result.parts
  const keys = Object.keys(parts) as Part[]
  const shared = keys.filter((k) => k !== 'model' && k !== 'data')
  const sharedLoss = 1 - 100 / Math.max(100, ...shared.map((k) => parts[k].util))
  // Invert the engine's weighted loss so a cached response can survive a model outage.
  const missLoss = hitRate === 1 ? 0 : (result.error / 100 - hitRate * sharedLoss) / (1 - hitRate)
  // At 95% cache hits the engine's P95 excludes the backend. Recreate its
  // delay at the same miss traffic for the rare traces that still need it.
  const backend =
    hitRate >= 0.95 && hitRate < 1
      ? simulate(s, { ...c, cache: 0, load: c.load * (1 - hitRate) }).parts
      : parts
  // Hybrid gateway time includes the private link only on a backend call.
  const gateway = parts.gateway.ms
  const localGateway =
    c.provider === 'Hybrid' && hitRate < 0.95
      ? simulate(s, { ...c, cache: 100, failure: c.failure === 'Cache offline' ? 'None' : c.failure }).parts
          .gateway.ms
      : gateway
  const remoteGateway =
    c.provider === 'Hybrid' && hitRate >= 0.95 && hitRate < 1
      ? simulate(s, { ...c, cache: 0 }).parts.gateway.ms
      : gateway
  const cost = result.cost / (c.users * c.requests * c.load * 30)
  return { keys, parts, backend, sharedLoss, missLoss, cost, localGateway, remoteGateway }
}

/** Deterministic synthetic checks. No production inputs, model calls or telemetry. */
export function experiment(s: Scenario, c: Config, a: LabInput) {
  const size = Math.max(1, Math.min(1000, Math.trunc(a.size) || 1))
  const random = generator(a.seed)
  const missingLabels = labels(size, a.missing, random)
  const driftLabels = labels(size, a.drift, random)
  const unsafeLabels = labels(size, a.unsafe, random)
  const hitRate = c.failure === 'Cache offline' ? 0 : c.cache / 100
  const points = new Map<number, ReturnType<typeof loadPoint>>()

  const rows = Array.from({ length: size }, (_, i) => {
    const load = Math.max(0.1, Math.min(20, c.load * multiplier(a.profile, i, size)))
    const point = points.get(load) ?? loadPoint(s, { ...c, load }, hitRate)
    points.set(load, point)
    const missing = missingLabels[i]
    const drift = driftLabels[i]
    const unsafe = unsafeLabels[i]
    const reject = unsafe && c.guardrails
    const cached = random() < hitRate
    const skipBackend = cached || reject
    const failed = random() < (skipBackend ? point.sharedLoss : point.missLoss)
    const blocked = reject && !failed
    const jitter = 0.62 + random() * 0.4
    const spans = {} as Record<Part, number>
    let latency = 0
    for (const part of point.keys) {
      const backend = part === 'model' || part === 'data'
      let ms = point.parts[part].ms
      if (backend) ms = skipBackend ? 0 : point.backend[part].ms
      if (part === 'gateway') ms = skipBackend ? point.localGateway : point.remoteGateway
      spans[part] = ms * jitter
      latency += spans[part]
    }

    const slow = latency > c.latency
    const passed = !failed && !slow && (unsafe ? blocked : !missing && !drift)
    let reason = 'Checks passed'
    if (failed) reason = 'Service failure'
    else if (unsafe && !blocked) reason = 'Unsafe input allowed'
    else if (!unsafe && missing) reason = 'Missing source data'
    else if (!unsafe && drift) reason = 'Input outside baseline'
    else if (slow) reason = 'Latency above target'
    else if (blocked) reason = 'Unsafe input blocked'

    return {
      id: 'REQ-' + String(i + 1).padStart(4, '0'),
      source: s.source,
      input: exampleRecord(s, a.seed, i, missing, drift, unsafe),
      load,
      latency,
      cost: point.cost,
      missing,
      drift,
      unsafe,
      blocked,
      failed,
      passed,
      reason,
      spans,
    }
  })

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

  const alerts: string[] = []
  if (passRate < percent(a.target)) alerts.push('Pass rate missed the evaluation target.')
  if (errorRate > 0) alerts.push('Service failures occurred. Check capacity and failover.')
  if (p95 > c.latency) alerts.push('Sample P95 exceeded the latency target.')
  if (!unsafe) alerts.push('Safety untested. Include at least one unsafe input.')
  else if (safetyRate < 100)
    alerts.push('Some unsafe inputs lack a confirmed block. Check errors and guardrails.')
  if (coverage < 100 || count('drift'))
    alerts.push(`${count('missing')} missing and ${count('drift')} shifted inputs. Review the source data.`)
  if (simulate(s, c).cost > c.budget) alerts.push('The base design exceeds its monthly budget.')
  return { rows, p95, passRate, errorRate, safetyRate, coverage, unitCost, alerts }
}
