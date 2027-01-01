import test from 'node:test'
import assert from 'node:assert/strict'
import { scenarios } from '../src/catalog'
import { fresh, validated, report } from '../src/design'

test('round trip all scenarios, truncate notes and drop unknown fields', () => {
  for (const s of scenarios) {
    const d = fresh(s)
    assert.deepEqual(validated(JSON.parse(JSON.stringify(d))), d)
    assert.ok(report(s, d).includes(s.test))
    const data = validated({
      ...d,
      extra: 'discard',
      checks: { '0': 'a'.repeat(800), '8': 'remove' },
      achieved: [0, 0, 6],
    })
    assert.deepEqual(data.checks, { '0': 'a'.repeat(500) })
    assert.deepEqual(data.achieved, [0])
    assert.equal('extra' in data, false)
  }
})
test('reject invalid imports before updating the draft', () => {
  const d = fresh(scenarios[0])
  for (const bad of [
    null,
    {},
    'text',
    { id: 'unknown', config: d.config },
    { ...d, config: {} },
    ...[
      { cache: 101 },
      { budget: -1 },
      { users: '1' },
      { load: Infinity },
      { requests: 1.2 },
      { model: 'XGBoost' },
      { failure: 'unknown' },
      { guardrails: 'yes' },
      { provider: 'sample' },
    ].map((p) => ({ ...d, config: { ...d.config, ...p } })),
  ]) {
    assert.throws(() => validated(bad))
  }
})
