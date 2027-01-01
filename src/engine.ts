import type { Scenario } from './catalog'

import { architecture, isBackend, operations, reviewFraction, schedule } from './architecture'
import type { Blueprint } from '../blueprint.mjs'
export type Part = string
export type Config = {
  generated?: Blueprint
  generationReview?: string
  nodeFault?: string
  skipReview?: boolean
  driverUnits?: number

  users: number
  requests: number
  load: number
  model: string
  provider: 'Azure' | 'AWS' | 'GCP' | 'Cloud agnostic' | 'Hybrid'
  failure: 'None' | 'Model outage' | 'Slow database' | 'Traffic spike' | 'Cache offline'
  cache: number
  replicas: number
  quota: number
  failover: boolean
  guardrails: boolean
  input: number
  output: number
  budget: number
  latency: number
  peak: number
}

// Synthetic workshop rates per million tokens, or per million predictions for ML.
// See docs/model.md before interpreting the results.
export const models = [
  { name: 'GPT-4o mini', input: 0.15, output: 0.6, ms: 640, ml: false },
  { name: 'GPT-4.1 mini', input: 0.4, output: 1.6, ms: 550, ml: false },
  { name: 'GPT-4.1', input: 2, output: 8, ms: 940, ml: false },
  { name: 'Claude Haiku 3.5', input: 0.8, output: 4, ms: 580, ml: false },
  { name: 'Claude Sonnet 4', input: 3, output: 15, ms: 1240, ml: false },
  { name: 'Gemini 2.5 Flash', input: 0.3, output: 2.5, ms: 490, ml: false },
  { name: 'Llama 3.3 70B', input: 0.65, output: 0.9, ms: 850, ml: false },
  { name: 'XGBoost', input: 24, output: 0, ms: 28, ml: true },
  { name: 'LightGBM', input: 17, output: 0, ms: 18, ml: true },
  { name: 'Random forest', input: 42, output: 0, ms: 65, ml: true },
  { name: 'MobileNetV3', input: 35, output: 0, ms: 23, ml: true },
]

const profiles = {
  RAG: { calls: 1, reads: 2, input: 1200, output: 240, peak: 18, cache: 20 },
  Agents: { calls: 2, reads: 3, input: 1600, output: 240, peak: 18, cache: 0 },
  ML: { calls: 1, reads: 1, input: 1, output: 1, peak: 9, cache: 0 },
  Multimodal: { calls: 1, reads: 2, input: 2400, output: 140, peak: 12, cache: 0 },
  Platform: { calls: 1, reads: 2, input: 750, output: 100, peak: 12, cache: 0 },
  'Generative AI': { calls: 1, reads: 1, input: 1800, output: 700, peak: 15, cache: 5 },
}

const providerFactors = { Azure: 1, AWS: 1.04, GCP: 0.96, 'Cloud agnostic': 1, Hybrid: 1 }
const preferredModels: Partial<Record<string, string>> = {
  quality: 'MobileNetV3',
  fraud: 'LightGBM',
}
const RPS_PER_REPLICA = 10
const TPM_PER_QUOTA = 1_200_000
const PREDICTIONS_PER_SECOND = 24

function modelFor(s: Scenario, name?: string) {
  const compatible = models.filter((m) => m.ml === (s.family === 'ML'))
  return compatible.find((m) => m.name === name) ?? compatible[0]!
}

export function defaults(s: Scenario): Config {
  const { calls, reads, input, output, peak, cache } = profiles[s.family]
  const model = modelFor(s, preferredModels[s.id])
  const rps = (s.users * s.requests * peak) / 86_400
  const misses = rps * (1 - cache / 100)
  const quotaUnits = model.ml
    ? misses / PREDICTIONS_PER_SECOND
    : (misses * calls * (input + output) * 60) / TPM_PER_QUOTA
  // Provision integer units at about 70% utilization or less before experiments.
  const replicaUnits = Math.max(rps / RPS_PER_REPLICA, (misses * reads) / 18)
  return {
    users: s.users,
    requests: s.requests,
    budget: s.budget,
    latency: s.latency,
    model: model.name,
    provider: 'Azure',
    load: 1,
    peak,
    cache,
    input,
    output,
    replicas: Math.min(128, Math.max(1, Math.ceil(replicaUnits / 0.7))),
    quota: Math.min(64, Math.max(1, Math.ceil(quotaUnits / 0.7))),
    guardrails: true,
    failover: false,
    failure: 'None',
  }
}

type Measurement = {
  cost: number
  util: number
  limit: number
  demand: number
  unit: string
  ms: number
}

const cents = (n: number) => Math.round(n * 100) / 100

function measure(cost: number, demand: number, limit: number, unit: string, baseMs: number): Measurement {
  const fraction = demand / limit
  // Bounded delay proxy. Over-capacity requests are shed rather than queued forever.
  const delay = 1 + 0.1 * Math.min(10, fraction / Math.max(0.1, 1 - fraction))
  return { cost: cents(cost), demand, limit, unit, util: 100 * fraction, ms: baseMs * delay }
}

export function updateConfig(s: Scenario, current: Config, patch: Partial<Config>): Config {
  const next = { ...current, ...patch }
  const graph = architecture(s, next)
  if (
    !Object.hasOwn(patch, 'driverUnits') &&
    next.driverUnits !== undefined &&
    architecture(s, current).finops.node !== graph.finops.node
  )
    delete next.driverUnits
  if (next.nodeFault && !graph.keys.includes(next.nodeFault)) delete next.nodeFault
  return next
}

export function activeOnRoute(id: string, review: boolean, blocked: boolean) {
  if (id === 'approval') return review
  return !blocked || !['notify', 'delivery', 'ledger', 'archive'].includes(id)
}

export function simulate(s: Scenario, c: Config) {
  const graph = architecture(s, c)
  const reviews = graph.byId.approval && !c.skipReview ? reviewFraction(graph) : 0
  const { calls, reads } = profiles[s.family]
  const model = modelFor(s, c.model)
  const daily = c.users * c.requests * c.load
  const rps = (daily * c.peak * (c.failure === 'Traffic spike' ? 3 : 1)) / 86_400
  const volume = (daily * 30) / 1_000_000
  const replicas = c.replicas
  const rate = providerFactors[c.provider]
  const cacheEnabled = c.cache > 0
  const cacheOffline = cacheEnabled && c.failure === 'Cache offline'
  const hit = cacheOffline ? 0 : c.cache / 100
  const miss = 1 - hit
  // Two discrete paths, with hits assumed faster. Select the path containing p95.
  const tailUsesBackend = hit < 0.95
  const slow = c.failure === 'Slow database' ? 5 : 1
  const outage = c.failure === 'Model outage' && !c.failover && miss > 0
  const callPrice = model.ml ? model.input : model.input * c.input + model.output * c.output
  const callMs = model.ml ? model.ms : model.ms * (0.3 + (0.1 * c.input) / 1200 + (0.6 * c.output) / 240)
  const modelDemand = rps * miss * calls * (model.ml ? 1 : (c.input + c.output) * 60)
  const modelLimit = c.quota * (model.ml ? PREDICTIONS_PER_SECOND : TPM_PER_QUOTA)
  const modelCost = volume * miss * calls * callPrice + (c.failover ? 95 * rate : 0)

  // Demand uses peak traffic. Monthly costs use offered volume at steady load.
  // Each component's ms is its contribution to the selected latency path.
  const core: Record<Part, Measurement> = {
    client: measure(0, rps, 110 * replicas, 'req/s', 30),
    gateway: measure(rate * (35 + 3 * volume), rps, 50 * replicas, 'req/s', 15),
    identity: measure(rate * (15 + 0.001 * c.users * c.load), rps, 75 * replicas, 'req/s', 12),
    app: measure(rate * 84 * replicas, rps, RPS_PER_REPLICA * replicas, 'req/s', 35),
    guard: c.guardrails
      ? measure(rate * 18 * volume, rps, 22 * replicas, 'req/s', 28)
      : measure(0, 0, 22 * replicas, 'req/s', 0),
    model: measure(modelCost, modelDemand, modelLimit, model.ml ? 'pred/s' : 'tokens/min', calls * callMs),
    data: measure(
      rate * (25 * replicas + 8 * volume * miss * reads),
      rps * miss * reads,
      (18 * replicas) / slow,
      'reads/s',
      20 * slow * reads,
    ),
    monitor: measure(rate * (12 * replicas + 5 * volume), rps, 55 * replicas, 'events/s', 6),
    cache: cacheEnabled
      ? measure(
          rate * (14 * replicas + 2 * volume),
          cacheOffline ? 0 : rps,
          65 * replicas,
          'req/s',
          cacheOffline ? 12 : 4,
        )
      : measure(0, 0, 65 * replicas, 'req/s', 0),
  }
  const parts: Record<string, Measurement> = {}
  const driver = graph.finops
  const units = c.driverUnits ?? driver.units
  const expense = { units, volume: 0, rate: 0, setup: 0 }
  for (const key of graph.keys) {
    if (core[key]) {
      parts[key] = core[key]
      continue
    }
    const [, fixed, price, capacity, ms] = operations[key]
    const fraction = key === 'approval' ? reviews : isBackend(key) ? miss : 1
    const multiplier = fraction * (key === driver.node ? units : 1)
    const volumeM = volume * multiplier
    const provisioned = fixed * rate * replicas
    parts[key] = measure(
      provisioned + price * rate * volumeM,
      rps * multiplier,
      capacity * replicas,
      'units/s',
      fraction ? ms * (key === driver.node ? Math.sqrt(units) : 1) : 0,
    )
    if (key === driver.node)
      Object.assign(expense, { volume: volumeM * 1e6, rate: price * rate, setup: provisioned })
  }
  if (outage) {
    // Mark the model saturated without introducing an infinite percentage.
    parts.model.util = Math.max(100, parts.model.util)
    parts.model.limit = 0
    parts.model.ms = 3000
  } else if (c.failure === 'Model outage' && c.failover) {
    parts.model.ms += 100
  }

  const keys = Object.keys(parts) as Part[]
  // ML assumes colocated features, scoring and controls on an internal network.
  if (model.ml) {
    for (const key of keys) if (key !== 'model') parts[key].ms *= 0.15
  }
  const peakPart = (list: Part[]) => list.reduce((a, b) => (parts[b].util > parts[a].util ? b : a))
  // Portability has a platform cost. A hybrid design also needs a private link.
  // Add the link delay after scaling colocated ML timings.
  if (c.provider === 'Hybrid') {
    parts.gateway.cost = cents(parts.gateway.cost + 125 + 30 * volume * miss)
  } else if (c.provider === 'Cloud agnostic') {
    parts.app.cost = cents(parts.app.cost + 45)
    parts.app.ms += 4
  }
  const fault =
    c.nodeFault && graph.keys.includes(c.nodeFault) && parts[c.nodeFault].demand > 0
      ? c.nodeFault
      : undefined
  if (fault) {
    parts[fault].limit = 0
    parts[fault].util = Math.max(100, parts[fault].util)
    parts[fault].ms = 1500
  }
  const bottleneck = peakPart(keys)
  const util = Math.max(...keys.map((k) => parts[k].util))
  const cost = cents(keys.reduce((sum, key) => sum + parts[key].cost, 0))
  const routeTimes = (backend: boolean) =>
    Object.fromEntries(
      keys.map((k) => {
        let ms = parts[k].ms
        if (isBackend(k) && !backend) ms = 0
        if (k === 'gateway' && c.provider === 'Hybrid' && !faultOnGateway) ms += 24 * Number(backend)
        return [k, ms]
      }),
    )
  const faultOnGateway = fault === 'gateway'
  const missTimes = routeTimes(true),
    hitTimes = routeTimes(false)
  for (const key of keys) parts[key].ms = (tailUsesBackend ? missTimes : hitTimes)[key]
  const { latency, critical } = schedule(graph, tailUsesBackend ? missTimes : hitTimes)
  // Fail only the routes that execute the failed service.
  function routeLoss(backend: boolean, review: boolean, blocked = false) {
    const times = backend ? missTimes : hitTimes
    let peak = 100
    for (const id of keys) {
      if (!times[id] || !activeOnRoute(id, review, blocked)) continue
      if (id === fault || (id === 'model' && outage)) return 1
      peak = Math.max(peak, parts[id].util)
    }
    return 1 - 100 / peak
  }
  const losses = {
    hit: routeLoss(false, false),
    hitReview: routeLoss(false, true),
    miss: routeLoss(true, false),
    missReview: routeLoss(true, true),
    blocked: routeLoss(false, false, true),
  }
  const sharedLoss = (1 - reviews) * losses.hit + reviews * losses.hitReview
  const missLoss = (1 - reviews) * losses.miss + reviews * losses.missReview
  const error = 100 * (hit * sharedLoss + miss * missLoss)
  const healthy =
    util < 100 && error === 0 && latency <= c.latency && cost <= c.budget && c.guardrails && !c.skipReview
  const tips: string[] = []
  if (fault) tips.push('Restore ' + graph.byId[fault].label + ' and replay its downstream requests.')
  if (c.skipReview) tips.push('Restore review routing before accepting the design.')
  if (outage) tips.push('Enable failover to route model calls to a standby endpoint.')
  if (cacheOffline) tips.push('Restore the cache. Misses now reach the model and data store.')
  if (slow > 1 && miss > 0) tips.push('Restore database performance or add replicas to absorb slow reads.')
  if (c.failure === 'Traffic spike')
    tips.push('Spread peak arrivals across time or provision for three times the normal peak.')
  if (parts.model.util >= 85 && !outage && fault !== 'model') {
    const units = Math.ceil((modelDemand * c.quota) / modelLimit / 0.8)
    tips.push(
      units <= 64
        ? `Raise model quota to ${units}× to target 80% utilization or less.`
        : 'Reduce peak model traffic. Even 64× quota leaves little headroom.',
    )
  }
  const replicaUtil = Math.max(...keys.filter((k) => k !== 'model').map((k) => parts[k].util))
  if (replicaUtil >= 85 && !fault) {
    const size = Math.ceil((replicaUtil * replicas) / 80)
    tips.push(
      size <= 128
        ? `Use ${size} replicas to keep service utilization at or below 80%.`
        : 'Reduce peak traffic. Even 128 replicas leave little headroom.',
    )
  }
  if (!c.guardrails) tips.push('Enable guardrails and verify that sensitive inputs are handled safely.')
  if (cost > c.budget) {
    tips.push(
      parts.model.cost >= cost / 2
        ? 'Compare inference costs and check quality before changing the model or request size.'
        : 'Review fixed capacity and service charges. Check peak demand before reducing replicas.',
    )
  }
  if (latency > c.latency && !outage) {
    tips.push(
      model.ml
        ? 'Benchmark a faster prediction model.'
        : 'Trim the output token budget or benchmark a faster model.',
    )
  }
  if (!tips.length) tips.push('Test a traffic spike and compare the result with the current design.')
  return {
    cost,
    latency,
    rps,
    util,
    error,
    parts,
    bottleneck,
    healthy,
    tips,
    architecture: graph,
    critical,
    hitTimes,
    missTimes,
    sharedLoss,
    missLoss,
    losses,
    expense,
    fault,
  }
}
