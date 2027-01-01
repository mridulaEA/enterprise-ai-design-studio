import test from 'node:test'
import assert from 'node:assert/strict'
import { readBlueprint } from '../blueprint.mjs'
import { scenarios, type Scenario } from '../src/catalog'
import { defaults, type Config } from '../src/engine'
import { localBlueprint } from '../src/localAgents'
import { getSchema } from '../src/records'

function checked(s: Scenario, changes: Partial<Config> = {}) {
  const cfg = { ...defaults(s), ...changes }
  const b = localBlueprint(s, cfg)
  assert.deepEqual(readBlueprint(b), b)
  const parents = new Set(b.nodes.flatMap((n) => n.after))
  for (const n of b.nodes) if (n.id !== 'monitor') assert.ok(parents.has(n.id), s.id + ' detached ' + n.id)
  const ids = b.nodes.map((n) => n.id)
  if (cfg.cache > 0) assert.ok(ids.includes('cache'))
  if (cfg.provider === 'Hybrid') assert.ok(ids.includes('gateway'))
  if (cfg.failover) assert.ok(ids.includes('router'))
  return b
}

test('the catalog compiles to distinct, connected execution graphs without counting labels', () => {
  const signatures = new Set<string>()
  for (const s of scenarios) {
    const b = checked(s)
    assert.deepEqual(b.schema, getSchema(s))
    const edges = b.nodes.flatMap((n) => n.after.map((parent) => parent + '>' + n.id)).sort()
    signatures.add(edges.join(','))
    assert.deepEqual(b, checked(s, { load: 7, failure: 'Traffic spike' }))
    checked(s, {
      users: 150000,
      requests: 120,
      latency: 100,
      provider: 'Hybrid',
      cache: 70,
      failover: true,
    })
  }
  assert.equal(signatures.size, scenarios.length)
})

function custom(brief: string, family: Scenario['family'] = 'Agents'): Scenario {
  return {
    ...scenarios[0],
    id: 'custom-new',
    industry: 'Energy',
    family,
    title: 'New design',
    brief,
    source: 'Work items',
    action: 'Result',
  }
}

test('the same custom ID produces different data flows for different business requirements', () => {
  const invoices = checked(
    custom('Scan invoices, reconcile amounts against orders, and request human payment approval.'),
  )
  const meeting = checked(custom('Transcribe audio recordings, then send summaries by email.'))
  const control = checked(
    custom('Trace downstream relationships and dependencies through an ownership graph.'),
  )
  assert.equal(invoices.schema.category, 'currency')
  assert.equal(invoices.finops.node, 'ocr')
  assert.ok(invoices.nodes.some((n) => n.id === 'approval'))
  assert.ok(!invoices.nodes.some((n) => n.id === 'transcribe'))
  assert.equal(meeting.finops.node, 'transcribe')
  assert.ok(meeting.nodes.some((n) => n.id === 'notify'))
  assert.ok(control.nodes.some((n) => n.id === 'graph'))
  assert.ok(control.nodes.some((n) => n.id === 'search' && n.after.includes('graph')))
})

test('brief complexity stays within the display contract across every family and latency tier', () => {
  const dense =
    'Batch search and graph indexing with live sensor event stream, OCR, voice, cameras, feature training, alert evaluation, consent, protected records, human approval, monitoring, synthetic simulation, inventory and pricing for payment reconciliation.'
  for (const family of new Set(scenarios.map((s) => s.family))) {
    for (const brief of ['New use case', dense, 'Compare article revisions and original claims']) {
      const s = custom(brief, family)
      for (const latency of [1, 2000, 86400000]) {
        checked(s, { latency, budget: 1, cache: 0 })
        checked(s, { latency, cache: 60, failover: true, provider: 'Hybrid' })
      }
    }
  }
})

test('load design, standby routing and latency budgets change explicit planning decisions', () => {
  const s = custom('Create short product descriptions.', 'Generative AI')
  const low = checked(s, { users: 100, requests: 4, latency: 800 })
  const high = checked(s, { users: 90000, requests: 5, latency: 2500, failover: true })
  assert.ok(!low.nodes.some((n) => n.id === 'queue'))
  assert.ok(high.nodes.some((n) => n.id === 'queue'))
  assert.equal(high.monitoring.node, 'router')
  assert.notEqual(high.monitoring.thresholdMs, low.monitoring.thresholdMs)
})

test('publication is not a public access grant and compact retrieval paths stay connected', () => {
  const chart = scenarios.find((s) => s.id === 'accessible-diagrams')!
  assert.ok(checked(chart).nodes.some((node) => node.id === 'identity'))
  const closure = scenarios.find((s) => s.id === 'erasure-proof')!
  const plan = checked(closure, {
    users: 150000,
    requests: 120,
    latency: 100,
    provider: 'Hybrid',
    cache: 70,
    failover: true,
  })
  assert.deepEqual(plan.nodes.find((node) => node.id === 'embed')?.after, ['graph'])
})
