import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plan, type Brief } from '../src/planner'
import { defaults, models, simulate } from '../src/engine'
import { readCustom } from '../src/custom'
import { providers } from '../src/design'

const brief: Brief = {
  brief: 'Help staff find current leave policies with citations.',
  industry: 'Human resources',
  family: 'RAG',
  provider: 'Azure',
  users: 10000,
  requests: 5,
  latency: 2500,
  budget: 5000,
}

test('local plan is repeatable, preserves targets and explains a transient and a sustained 3× load', () => {
  const result = plan(Object.freeze({ ...brief }))
  assert.deepEqual(result, plan(brief))
  const { scenario, config, review, alternatives } = result
  assert.equal(scenario.id, 'custom')
  assert.match(scenario.title, /leave policies/)
  assert.equal(scenario.source, 'Policy revisions')
  assert.match(scenario.action, /Policy/)
  assert.equal(new Set(scenario.stages).size, 4)
  assert.ok(alternatives > models.length)
  assert.ok(review.includes(String(alternatives)))
  assert.match(review, /3× peak/)
  assert.match(review, /Sustained 3×/)
  assert.match(review, /50,000/)
  assert.ok(review.includes(config.model))
  assert.ok(config.guardrails)
  for (const k of ['users', 'requests', 'latency', 'budget'] as const) {
    assert.equal(scenario[k], brief[k])
    assert.equal(config[k], brief[k])
  }
  const base = simulate(scenario, config)
  const burst = simulate(scenario, { ...config, failure: 'Traffic spike' })
  const sustained = simulate(scenario, { ...config, load: 3 })
  assert.ok(base.healthy && burst.healthy)
  assert.equal(base.cost, burst.cost)
  assert.ok(sustained.cost > base.cost)
  assert.equal(sustained.rps, burst.rps)
  assert.doesNotThrow(() =>
    readCustom({ ...scenario, id: 'custom-123456789012', origin: 'Local planner', review }),
  )
})

test('tight budget prioritizes baseline service, faster latency changes the selected model', () => {
  const { scenario, config, review } = plan({ ...brief, budget: 890 })
  assert.ok(simulate(scenario, config).healthy)
  assert.ok(simulate(scenario, { ...config, failure: 'Traffic spike' }).error > 0)
  assert.match(review, /misses targets/)
  const quick = plan({ ...brief, latency: 760 })
  assert.notEqual(quick.config.model, defaults(quick.scenario).model)
  assert.ok(simulate(quick.scenario, quick.config).healthy)
})

test('infeasible briefs keep their original constraints and report a shortfall', () => {
  for (const challenge of [
    { budget: 1, latency: 1 },
    { users: 1000000000, requests: 1000000 },
  ]) {
    const input = { ...brief, ...challenge }
    const { scenario, config, review } = plan(input)
    assert.equal(config.latency, input.latency)
    assert.equal(config.budget, input.budget)
    assert.ok(!simulate(scenario, config).healthy)
    assert.match(review, /No tested profile meets all base targets/)
    assert.doesNotMatch(review, /Infinity|NaN/)
    assert.ok(config.quota <= 64 && config.replicas <= 128)
  }
})

test('local rules adapt content, sensitive processing and model compatibility across deployment targets', () => {
  const inputs = [
    ['RAG', 'Explain coverage in private policy documents'],
    ['ML', 'Predict retail inventory demand using sales history'],
    ['Agents', 'Review invoices and check order quantities with failover'],
    ['Platform', 'Measure FinOps costs for shared inference'],
    ['Multimodal', 'Extract speech from contact center calls'],
    ['Generative AI', 'Draft summaries of contracts for reviewers'],
  ] as const
  const titles = new Set<string>()
  const actions = new Set<string>()
  const sources = new Set<string>()
  for (const [family, description] of inputs) {
    const provider = providers[titles.size % providers.length]
    const { scenario: s, config: c } = plan({
      ...brief,
      provider,
      family,
      brief: description,
      industry: 'Insurance',
    })
    assert.equal(c.provider, provider)
    assert.ok(models.some((m) => m.name === c.model && m.ml === (family === 'ML')))
    assert.match(s.test, /Insurance/)
    assert.match(s.risk, /sensitive/)
    assert.equal(c.cache, 0)
    assert.equal(c.failover, family === 'Agents')
    assert.ok(s.stages[2].includes(provider))
    titles.add(s.title)
    actions.add(s.action)
    sources.add(s.source)
  }
  for (const group of [titles, actions, sources]) assert.equal(group.size, inputs.length)
  const visual = plan({ ...brief, family: 'ML', brief: 'Classify defects on camera images.' })
  assert.equal(visual.config.model, 'MobileNetV3')
})

test('invalid input fails before planning and never silently changes the requested targets', () => {
  for (const invalid of [
    { brief: '  ' },
    { industry: '' },
    { brief: 'x'.repeat(2501) },
    { users: 0 },
    { requests: 1.5 },
    { latency: NaN },
    { budget: Infinity },
    { provider: 'Unknown' },
    { family: 'toString' },
  ])
    assert.throws(() => plan({ ...brief, ...invalid } as Brief), RangeError)
})
