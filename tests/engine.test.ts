import assert from 'node:assert/strict'
import test from 'node:test'
import { scenarios } from '../src/catalog'
import { defaults, models, simulate, type Config } from '../src/engine'

const knowledge = scenarios.find((s) => s.id === 'knowledge')!
const baseline = defaults(knowledge)
const run = (patch: Partial<Config> = {}) => simulate(knowledge, { ...baseline, ...patch })
const near = (value: number, target: number) =>
  assert.ok(Math.abs(value - target) < 1e-7, `Expected ${target}, got ${value}`)

test('knowledge baseline reconciles peak demand and a 30-day bill', () => {
  const result = run()
  assert.equal(baseline.model, 'GPT-4o mini')
  assert.equal(result.healthy, true)
  assert.equal(result.bottleneck, 'model')
  near(result.rps, (50_000 * 18) / 86_400)
  assert.equal(result.parts.model.demand, 720_000)
  assert.equal(result.parts.model.unit, 'tokens/min')
  assert.equal(result.parts.model.limit, 1_200_000)
  assert.equal(result.util, 60)
  assert.equal(result.parts.model.cost, 388.8)
  assert.equal(result.cost, 830.8)
  near(result.latency, 962.8253915551322)
})

test('a spike changes peak demand, while sustained growth increases model spend', () => {
  const spike = run({ failure: 'Traffic spike' })
  const sustained = run({ load: 3 })
  near(spike.rps, sustained.rps)
  near(spike.error, sustained.error)
  assert.equal(spike.cost, run().cost)
  near(sustained.parts.model.cost, 3 * run().parts.model.cost)
  assert.equal(spike.util, 180)
  const expectedLoss = 0.2 * (1 - 20 / 31.25) + 0.8 * (1 - 100 / 180)
  near(spike.error, expectedLoss * 100)
  assert.ok(run({ load: 3, quota: 3 }).error > 0)
  assert.ok(run({ load: 3, replicas: 4 }).error > 0)
  const resolved = run({ load: 3, replicas: 4, quota: 3 })
  assert.equal(resolved.error, 0)
  assert.ok(resolved.healthy)
})

test('outages spare cached answers, standby restores the backend at a premium', () => {
  const failure = 'Model outage'
  const down = run({ failure })
  assert.equal(down.error, 80)
  assert.equal(down.parts.model.limit, 0)
  assert.equal(down.healthy, false)
  assert.equal(run({ failure, cache: 0 }).error, 100)
  assert.equal(run({ failure, cache: 100 }).error, 0)
  const recovered = run({ failure, failover: true })
  assert.ok(recovered.healthy)
  near(recovered.latency, run().latency + 100 + recovered.parts.router.ms)
  near(recovered.cost, run().cost + 95 + recovered.parts.router.cost)
})

test('slow reads become the bottleneck until replicas are added', () => {
  const failure = 'Slow database'
  const result = run({ failure })
  assert.equal(result.bottleneck, 'data')
  near(result.parts.data.limit, run().parts.data.limit / 5)
  assert.ok(result.error > 0)
  assert.ok(run({ failure, replicas: 6 }).healthy)
})

test('offline cache forwards all traffic, but provisioned cache still costs money', () => {
  const uncached = run({ cache: 0 })
  const offline = run({ failure: 'Cache offline' })
  assert.equal(offline.parts.cache.demand, 0)
  assert.ok(offline.cost > uncached.cost)
  assert.equal(offline.parts.model.cost, uncached.parts.model.cost)
  assert.equal(uncached.parts.cache.cost, 0)
  assert.equal(run({ cache: 100 }).parts.data.demand, 0)
  assert.equal(run({ cache: 100 }).parts.model.cost, 0)
  assert.equal(run({ cache: 95 }).parts.model.ms, 0)
  assert.ok(run({ cache: 94 }).parts.model.ms > 0)
})

test('provider prices affect infrastructure only, model selection affects rates and latency', () => {
  const first = run()
  const second = run({ provider: 'AWS' })
  const third = run({ provider: 'GCP' })
  assert.ok(second.cost > first.cost && first.cost > third.cost)
  assert.equal(second.parts.model.cost, third.parts.model.cost)
  assert.equal(second.latency, third.latency)
  assert.ok(run({ model: 'GPT-4.1' }).cost > first.cost)
  assert.ok(run({ output: 480 }).latency > first.latency)
  assert.ok(run({ input: 2400 }).parts.model.demand > first.parts.model.demand)
})

test('budget, latency and guardrails each gate health even with spare capacity', () => {
  const atCapacity = run({ users: 19_200, quota: 2 })
  assert.equal(atCapacity.util, 100)
  assert.equal(atCapacity.error, 0)
  assert.equal(atCapacity.healthy, false)
  assert.equal(run({ budget: 839 }).healthy, true)
  assert.equal(run({ budget: 838 }).healthy, false)
  assert.equal(run({ latency: 900 }).healthy, false)
  const bypass = run({ guardrails: false })
  assert.equal(bypass.parts.guard.cost, 0)
  assert.equal(bypass.error, 0)
  assert.equal(bypass.healthy, false)
  assert.ok(bypass.tips.some((tip) => tip.includes('guardrails')))
})

test('ML uses prediction units and ignores token controls', () => {
  const ml = scenarios.find((s) => s.id === 'maintenance')!
  const config = defaults(ml)
  const result = simulate(ml, config)
  assert.equal(result.parts.model.unit, 'pred/s')
  near(result.parts.model.demand, result.rps)
  near(result.parts.model.cost, 2.88 * 24)
  assert.deepEqual(result, simulate(ml, { ...config, input: 2000, output: 500 }))
})

test('agents use two model calls and three data reads per uncached request', () => {
  const agent = scenarios.find((s) => s.family === 'Agents')!
  const result = simulate(agent, { ...baseline, cache: 0 })
  near(result.parts.data.demand, result.rps * 3)
  near(result.parts.model.demand, result.rps * 2 * 1440 * 60)
})

test('each scenario can meet its original targets and recover capacity at triple load', () => {
  for (const s of scenarios) {
    const cfg = defaults(s)
    const base = simulate(s, cfg)
    assert.deepEqual(
      [cfg.users, cfg.requests, cfg.budget, cfg.latency, cfg.load],
      [s.users, s.requests, s.budget, s.latency, 1],
    )
    assert.ok(base.healthy, s.id)
    const growth = {
      ...cfg,
      load: 3,
      quota: Math.min(64, 3 * cfg.quota),
      replicas: Math.min(128, 3 * cfg.replicas),
    }
    const recovered = simulate(s, growth)
    assert.ok(recovered.util < 100, s.id)
    assert.equal(recovered.error, 0, s.id)
    assert.ok(simulate(s, { ...growth, failure: 'Model outage' }).error > 0, s.id)
    assert.equal(simulate(s, { ...growth, failure: 'Model outage', failover: true }).error, 0, s.id)
  }
})

test('every catalog entry reconciles component totals across failures and extreme inputs', () => {
  for (const s of scenarios) {
    const cfg = defaults(s)
    assert.ok(
      models.some((m) => m.name === cfg.model && m.ml === (s.family === 'ML')),
      s.id,
    )
    for (const failure of [
      'None',
      'Model outage',
      'Slow database',
      'Traffic spike',
      'Cache offline',
    ] as const) {
      for (const settings of [
        cfg,
        { ...cfg, cache: 100, load: 0.1, input: 1, output: 1, quota: 64, replicas: 128 },
        { ...cfg, cache: 0, load: 20, input: 32_000, output: 32_000, peak: 100, replicas: 1, quota: 1 },
      ]) {
        const r = simulate(s, { ...settings, failure })
        const parts = Object.values(r.parts)
        assert.deepEqual(Object.keys(r.parts), r.architecture.keys)
        assert.ok(r.error >= 0 && r.error <= 100, s.id)
        assert.ok([r.cost, r.latency, r.rps, r.util].every(Number.isFinite), s.id)
        near(
          r.cost,
          parts.reduce((sum, p) => sum + p.cost, 0),
        )
        near(
          r.latency,
          r.critical.reduce((sum, id) => sum + r.parts[id].ms, 0),
        )
        assert.equal(r.util, Math.max(...parts.map((p) => p.util)))
        assert.equal(r.util, r.parts[r.bottleneck].util)
      }
    }
  }
})
