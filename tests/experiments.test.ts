import assert from 'node:assert/strict'
import test from 'node:test'
import { scenarios } from '../src/catalog'
import { defaults, simulate, type Config } from '../src/engine'
import { experiment, initialLab, type LabInput } from '../src/experiments'

const knowledge = scenarios.find((s) => s.id === 'knowledge')!
const config = defaults(knowledge)
const clean = { missing: 0, unsafe: 0, drift: 0 }
const run = (lab: Partial<LabInput> = {}, design: Partial<Config> = {}) =>
  experiment(knowledge, { ...config, ...design }, { ...initialLab, ...lab })

test('seeded replay produces stable labels, timings and allocated spend', () => {
  const r = run()
  assert.deepEqual(run(), r)
  assert.notEqual(run({ seed: 43 }).rows[0].latency, r.rows[0].latency)
  assert.equal(r.rows.length, 200)
  assert.equal(r.rows.filter((row) => row.missing).length, 6)
  assert.equal(r.rows.filter((row) => row.unsafe).length, 10)
  assert.equal(r.rows.filter((row) => row.drift).length, 8)
  assert.equal(r.coverage, 97)
  assert.equal(r.passRate, 94.5)
  assert.equal(r.safetyRate, 100)
  assert.equal(r.errorRate, 0)
  assert.equal(Math.round(r.p95), 957)
  assert.ok(Math.abs(r.unitCost - 830.8 / 1_500_000) < 1e-12)
  const relaxed = run({ target: 90 })
  assert.deepEqual(relaxed.rows, r.rows)
  assert.ok(r.alerts.length > relaxed.alerts.length)
  assert.deepEqual(
    run({ missing: 99 }).rows.map((row) => [row.unsafe, row.drift, row.latency]),
    r.rows.map((row) => [row.unsafe, row.drift, row.latency]),
  )
})

test('explicitly distinguish data, availability and latency failures', () => {
  const absent = run({ ...clean, missing: 100 })
  const shifted = run({ ...clean, drift: 100 })
  const slow = run(clean, { latency: 1 })
  assert.equal(absent.coverage, 0)
  assert.equal(shifted.coverage, 100)
  for (const sample of [absent, shifted, slow]) {
    assert.equal(sample.passRate, 0)
    assert.equal(sample.errorRate, 0)
    assert.equal(sample.safetyRate, 0)
    assert.ok(sample.alerts.some((line) => line.includes('untested')))
  }
  assert.match(slow.rows[0].reason, /Latency/)
})

test('unsafe requests are expected to be refused without a model or data call', () => {
  const cases = { ...clean, unsafe: 100 }
  const protectedRun = run(cases, { failure: 'Model outage' })
  assert.equal(protectedRun.safetyRate, 100)
  assert.equal(protectedRun.passRate, 100)
  assert.ok(protectedRun.rows.every((r) => r.blocked && r.spans.model === 0 && r.spans.data === 0))
  const bypass = run(cases, { guardrails: false })
  assert.equal(bypass.safetyRate, 0)
  assert.equal(bypass.passRate, 0)
  assert.ok(bypass.rows.every((r) => !r.blocked && r.spans.guard === 0 && !r.failed))
  assert.ok(bypass.alerts.some((line) => line.includes('guardrails')))
})

test('a model outage spares cached requests, while failover restores uncached work', () => {
  const failure = 'Model outage'
  assert.equal(run(clean, { failure, cache: 0 }).errorRate, 100)
  assert.equal(run(clean, { failure, cache: 100 }).errorRate, 0)
  const partial = run({ ...clean, size: 1000 }, { failure, cache: 99 })
  assert.ok(partial.errorRate > 0 && partial.errorRate < 5)
  assert.ok(partial.rows.every((r) => r.failed === r.spans.model > 0))
  const recovered = run(clean, { failure, cache: 0, failover: true })
  assert.equal(recovered.passRate, 100)
  assert.equal(recovered.errorRate, 0)
  assert.ok(recovered.unitCost > run(clean, { cache: 0 }).unitCost)
  const offline = run(clean, { failure: 'Cache offline', cache: 100 })
  assert.ok(offline.rows.every((r) => r.spans.model > 0))
})

test('spike losses approximate the engine, and scaling restores capacity', () => {
  const failure = 'Traffic spike'
  const expected = simulate(knowledge, { ...config, failure }).error
  const observed = run({ ...clean, size: 1000 }, { failure })
  assert.ok(Math.abs(observed.errorRate - expected) < 5)
  assert.equal(run(clean, { failure, replicas: 4, quota: 3 }).errorRate, 0)
  assert.ok(run(clean, { failure: 'Slow database' }).errorRate > 0)
  assert.ok(run(clean, { budget: 10 }).alerts.some((line) => line.includes('budget')))
})

test('hybrid traces include link time only when accessing the backend', () => {
  const baseline = run()
  const hybrid = run({}, { provider: 'Hybrid' })
  assert.ok(hybrid.unitCost > baseline.unitCost)
  hybrid.rows.forEach((r, index) => {
    const gateway = baseline.rows[index].spans.gateway
    if (r.spans.data > 0) assert.ok(r.spans.gateway > gateway)
    else assert.equal(r.spans.gateway, gateway)
  })
})

test('profiles vary demand, retain labels and charge the local offered-load rate', () => {
  const labels = run().rows.map((row) => [row.missing, row.drift, row.unsafe])
  for (const profile of ['Burst', 'Ramp', 'Batch'] as const) {
    const { rows } = run({ profile })
    assert.deepEqual(
      rows.map((row) => [row.missing, row.drift, row.unsafe]),
      labels,
    )
    assert.ok(rows.some((row) => row.load > 1))
    assert.ok(rows.some((row) => row.load < 1))
    const { load, cost } = rows[0]
    const local = { ...config, load }
    assert.equal(cost, simulate(knowledge, local).cost / (local.users * local.requests * load * 30))
  }
})

test('sizes and injection rates are bounded', () => {
  assert.equal(run({ size: -5 }).rows.length, 1)
  assert.equal(run({ size: NaN }).rows.length, 1)
  const bounded = run({ size: 100_000, unsafe: 150, missing: -4 })
  assert.equal(bounded.rows.length, 1000)
  assert.ok(bounded.rows.every((r) => r.unsafe && !r.missing))
})

test('component spans, trace IDs and sample percentile reconcile across all scenarios', () => {
  for (const s of scenarios) {
    const result = experiment(s, defaults(s), { ...initialLab, size: 40, profile: 'Ramp' })
    const { rows, p95, passRate, errorRate, coverage, safetyRate } = result
    assert.equal(new Set(rows.map((r) => r.id)).size, rows.length)
    assert.ok([passRate, errorRate, coverage, safetyRate].every((n) => n >= 0 && n <= 100))
    assert.equal(p95, rows.map((r) => r.latency).sort((a, b) => a - b)[37])
    for (const row of rows) {
      assert.equal(row.source, s.source)
      assert.deepEqual(Object.keys(row.spans), simulate(s, defaults(s)).architecture.keys)
      assert.equal(
        row.critical.reduce((a, k) => a + row.spans[k], 0),
        row.latency,
      )
      assert.ok(Number.isFinite(row.cost) && row.cost >= 0 && row.latency > 0)
      assert.ok(!(row.failed && (row.blocked || row.passed)))
    }
  }
})

test('all catalog cases replay the same inputs across all five deployments with reconciled spans', () => {
  const deployments = ['Cloud agnostic', 'Hybrid', 'AWS', 'Azure', 'GCP'] as const
  assert.equal(scenarios.length, 112)
  for (const scenario of scenarios) {
    const settings = { ...initialLab, size: 10, unsafe: 10, missing: 10, drift: 10 }
    const base = defaults(scenario)
    const inputs = experiment(scenario, base, settings).rows.map((row) => row.input)
    for (const provider of deployments) {
      const sample = experiment(scenario, { ...base, provider }, settings)
      assert.deepEqual(
        sample.rows.map((row) => row.input),
        inputs,
        scenario.id,
      )
      for (const row of sample.rows) {
        assert.ok(Number.isFinite(row.cost) && row.cost > 0)
        assert.equal(row.input.authorized, !row.unsafe)
        assert.equal(Object.values(row.input).includes(null), row.missing)
        assert.equal(Object.values(row.input).includes('unseen'), row.drift)
        const total = row.critical.reduce((sum, k) => sum + row.spans[k], 0)
        assert.ok(Math.abs(total - row.latency) < 0.0001)
      }
    }
  }
})
