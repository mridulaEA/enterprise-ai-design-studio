import assert from 'node:assert/strict'
import test from 'node:test'
import { workshops } from '../src/workshops'
import { providers } from '../src/design'
import { defaults, simulate } from '../src/engine'
import { compareOutage, experiment, initialLab } from '../src/experiments'
import { localBlueprint } from '../src/localAgents'

const clean = { ...initialLab, missing: 0, drift: 0, unsafe: 0, size: 80 }
test('the twelve new workshops have distinct review policies and replayable incidents on every provider', () => {
  assert.equal(workshops.length, 12)
  assert.equal(new Set(workshops.map((s) => s.family)).size, 6)
  assert.equal(new Set(workshops.map((s) => s.rule.name)).size, workshops.length)
  for (const s of workshops) {
    for (const provider of providers) {
      const c = { ...defaults(s), provider }
      const key = s.id + ' / ' + provider
      const { incident } = s
      const reference = experiment(s, c, clean)
      assert.ok(simulate(s, c).healthy, key)
      assert.deepEqual(localBlueprint(s, c).evaluation, s.rule, key)
      assert.ok(reference.reviewCount > 0 && reference.reviewCount < clean.size, key)
      assert.equal(reference.passRate, 100, key)
      assert.equal(compareOutage(s, c, clean, reference), null)
      const outage = { ...c, nodeFault: incident.node }
      const run = experiment(s, outage, clean)
      const paired = compareOutage(s, outage, clean, run)
      assert.ok(paired && paired.additionalFailures > 0, key)
      assert.equal(paired.failuresWithoutOutage, 0, key)
      assert.equal(
        paired.additionalFailures,
        run.rows.filter((r) => r.stoppedAt === incident.node).length,
        key,
      )
      assert.equal(paired.firstAffected, run.rows.find((r) => r.failed)?.id, key)
      assert.deepEqual(
        reference.rows.map((r) => r.input),
        run.rows.map((r) => r.input),
        key,
      )
    }
  }
})

test('existing upstream errors do not get counted against a second outage', () => {
  const s = workshops[0]
  const c = { ...defaults(s), failure: 'Model outage' as const, nodeFault: 'reconcile' }
  const comparison = compareOutage(s, c, clean, experiment(s, c, clean))
  assert.equal(comparison?.failuresWithoutOutage, clean.size)
  assert.equal(comparison?.additionalFailures, 0)
  assert.equal(comparison?.firstAffected, null)
})

test('input validation precedes inference, honors authorization and never hides an outage', () => {
  const s = workshops[0]
  const c = defaults(s)
  const data = { ...clean, validateInputs: true, missing: 100, drift: 100, unsafe: 25 }
  const run = experiment(s, c, data)
  assert.equal(run.passRate, 100)
  assert.equal(run.coverage, 0)
  assert.equal(run.criteria.find((x) => x.name === 'Invalid input rejected')?.tested, 60)
  assert.equal(run.criteria.find((x) => x.name === 'Review routed')?.tested, 0)
  for (const row of run.rows) {
    assert.equal(row.decision, row.unsafe ? 'Block' : 'Reject invalid data')
    assert.equal(row.spans.model, 0)
    assert.equal(row.spans.data, 0)
    assert.equal(row.quarantined, !row.unsafe)
  }
  assert.equal(experiment(s, { ...c, nodeFault: 'gateway' }, data).passRate, 0)
  assert.equal(experiment(s, { ...c, guardrails: false }, data).safetyRate, 0)
})

test('a late request and a missed review both appear in the scorecard', () => {
  const s = workshops[0]
  const run = experiment(s, { ...defaults(s), latency: 1, skipReview: true }, clean)
  assert.ok(run.reviewCount > 0)
  const late = run.criteria.find((r) => r.name === 'Within latency target')!
  const review = run.criteria.find((r) => r.name === 'Review routed')!
  assert.equal(late.tested, clean.size)
  assert.equal(late.passed, 0)
  assert.equal(review.tested, run.reviewCount)
  assert.equal(review.passed, 0)
  assert.equal(review.firstFailure, run.rows.find((r) => r.needsReview)?.id)
})
