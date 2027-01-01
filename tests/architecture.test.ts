import { plan } from '../src/planner'
import test from 'node:test'
import assert from 'node:assert/strict'
import { scenarios } from '../src/catalog'
import { defaults, simulate, updateConfig } from '../src/engine'
import { experiment, initialLab } from '../src/experiments'
import { details, fresh, validated, readRevision } from '../src/design'
import { localBlueprint } from '../src/localAgents'
import { readBlueprint, specialists } from '../blueprint.mjs'
import { operations } from '../src/architecture'

const item = scenarios[0]
const c = defaults(item)
const generated = localBlueprint(item, c)
const clean = { ...initialLab, size: 100, missing: 0, unsafe: 0, drift: 0 }

test('real dependencies determine parallel execution time with identical component costs', () => {
  const serial = {
    ...generated,
    nodes: generated.nodes.map((n, i, nodes) => ({ ...n, after: i ? [nodes[i - 1].id] : [] })),
  }
  const parallel = {
    ...serial,
    nodes: serial.nodes.map((n, i, nodes) =>
      i === 2 ? { ...n, after: ['client'] } : i === 3 ? { ...n, after: [nodes[1].id, nodes[2].id] } : n,
    ),
  }
  const a = simulate(item, { ...c, generated: serial }),
    b = simulate(item, { ...c, generated: parallel })
  assert.equal(a.cost, b.cost)
  assert.equal(a.critical.length, b.critical.length + 1)
  assert.ok(a.latency > b.latency)
  const first = experiment(item, { ...c, generated: parallel }, clean).rows[0]
  assert.equal(first.starts[serial.nodes[1].id], first.starts[serial.nodes[2].id])
})

test('every default plan uses priced services, validated rules, consistent labels and stoppable components', () => {
  assert.deepEqual(Object.keys(operations).sort(), [...specialists].sort())
  for (const s of scenarios) {
    const base = { ...defaults(s), cache: 0 }
    const r = simulate(s, base)
    const b = localBlueprint(s, base)
    assert.deepEqual(readBlueprint(b), b)
    assert.deepEqual(Object.keys(details(s, base)), Object.keys(r.parts))
    const key = b.finops.node
    assert.ok(r.parts[key].cost > 0)
    const raised = simulate(s, { ...base, driverUnits: b.finops.units * 2 })
    assert.ok(raised.expense.volume > r.expense.volume)
    assert.ok(raised.parts[key].demand > r.parts[key].demand)
    const report = experiment(s, { ...base, nodeFault: key }, { ...clean, size: 3 })
    assert.equal(report.errorRate, 100, s.id)
    for (const row of report.rows) {
      assert.equal(row.stoppedAt, key)
      for (const n of b.nodes.filter((n) => n.after.includes(key))) assert.equal(row.spans[n.id], 0)
    }
    const saved = validated(JSON.parse(JSON.stringify({ ...fresh(s), config: { ...base, generated: b } })))
    assert.deepEqual(saved.config.generated, b)
  }
})

test('generated monitoring and review conditions drive results on the same inputs', () => {
  const plan = { ...generated, monitoring: { ...generated.monitoring, node: 'model', thresholdMs: 5 } }
  const normal = experiment(item, { ...c, generated: plan }, clean)
  assert.ok(normal.thresholdExceeded)
  assert.ok(normal.reviewCount > 0 && normal.reviewCount < clean.size)
  const skipped = experiment(item, { ...c, generated: plan, skipReview: true }, clean)
  assert.equal(skipped.reviewed, 0)
  assert.deepEqual(
    normal.rows.map((r) => r.input),
    skipped.rows.map((r) => r.input),
  )
  assert.equal(skipped.rows.filter((r) => !r.passed).length, normal.reviewCount)
  const rerouted = experiment(
    item,
    {
      ...c,
      generated: {
        ...plan,
        evaluation: { ...plan.evaluation, field: 'measure', operator: 'gte', value: plan.schema.min },
      },
    },
    clean,
  )
  assert.equal(rerouted.reviewed, clean.size)
})

test('invalid imports cannot change costs or reference components outside the plan', () => {
  for (const bad of [
    { ...generated, nodes: generated.nodes.slice().reverse() },
    { ...generated, schema: { ...generated.schema, measure: 'constructor' } },
    { ...generated, finops: { ...generated.finops, node: 'unknown' } },
    { ...generated, monitoring: { ...generated.monitoring, thresholdMs: Infinity } },
  ]) {
    assert.throws(() => validated({ ...fresh(item), config: { ...c, generated: bad } }))
  }
})

test('approval outages fail only flagged rows, even on a cache hit', () => {
  const s = scenarios.find((x) => x.id === 'supply')!
  for (const cache of [0, 100]) {
    const cfg = { ...defaults(s), cache, nodeFault: 'approval' }
    const run = experiment(s, cfg, { ...initialLab, missing: 0, drift: 0 })
    assert.equal(run.reviewCount, 15)
    assert.equal(run.reviewed, 0)
    assert.equal(run.errorRate, 7.5)
    assert.ok(run.rows.every((r) => r.failed === r.needsReview && r.failed === r.spans.approval > 0))
    assert.ok(
      run.rows.filter((r) => r.failed).every((r) => r.stoppedAt === 'approval' && !r.spans.delivery),
    )
    assert.ok(Math.abs(simulate(s, cfg).error - (100 * 10) / 96) < 1e-9)
    const restored = experiment(s, { ...cfg, nodeFault: undefined }, clean)
    assert.ok(restored.rows.some((r) => r.routed))
    assert.ok(restored.rows.every((r) => r.routed === r.spans.approval > 0))
    assert.equal(simulate(s, { ...cfg, skipReview: true }).error, 0)
  }
})

test('skipped services cannot cause outages for blocked or bypassed requests', () => {
  const blocked = experiment(item, { ...c, nodeFault: 'delivery' }, { ...clean, unsafe: 100 })
  assert.equal(blocked.errorRate, 0)
  assert.equal(blocked.safetyRate, 100)
  assert.ok(blocked.alerts.some((text) => text.includes('Review routing untested')))
  assert.equal(simulate(item, { ...c, nodeFault: 'guard', guardrails: false }).error, 0)
  assert.equal(simulate(item, { ...c, nodeFault: 'model', cache: 100 }).fault, undefined)
})

test('revised briefs retain their own data contract, walkthrough and active outage on import', () => {
  const { scenario, config } = plan(
    {
      ...item,
      provider: 'Azure',
      brief: 'Extract and validate invoice totals from receipts. Flag large invoices for manual review.',
    },
    item,
  )
  const draft = {
    ...fresh(item),
    revision: readRevision(scenario),
    config: { ...config, nodeFault: 'ocr' },
  }
  const restored = validated(JSON.parse(JSON.stringify(draft)))
  const result = simulate({ ...item, ...restored.revision }, restored.config)
  assert.equal(result.fault, 'ocr')
  assert.equal(result.architecture.schema.category, 'currency')
  assert.equal(restored.revision?.source, 'Supplier invoices')
  assert.notDeepEqual(restored.revision?.stages, item.stages)
})

test('FinOps overrides apply only to the priced operation', () => {
  const s = scenarios.find((x) => x.id === 'digest')!
  const base = { ...defaults(s), driverUnits: 0.02 }
  const next = updateConfig(s, base, { users: 8500 })
  assert.equal(simulate(s, base).architecture.finops.node, 'batch')
  assert.equal(simulate(s, next).architecture.finops.node, 'ledger')
  assert.equal(next.driverUnits, undefined)
  assert.equal(simulate(s, next).expense.units, 1)
  assert.equal(updateConfig(s, base, { load: 2 }).driverUnits, 0.02)
})
