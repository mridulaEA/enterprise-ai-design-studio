import assert from 'node:assert/strict'
import test from 'node:test'
import { readPolicy } from '../blueprint.mjs'
import { architecture } from '../src/architecture'
import { scenarios } from '../src/catalog'
import { providers } from '../src/design'
import { defaults } from '../src/engine'
import { experiment, initialLab } from '../src/experiments'
import { evaluationBatch } from '../src/live'
import { localBlueprint } from '../src/localAgents'

type Policy = ReturnType<typeof readPolicy>
type Rows = ReturnType<typeof experiment>['rows']

// Derive the answer from the record alone. No access to lab flags, decisions or scores.
function expected(record: Rows[number]['input'], { schema, evaluation: rule }: Policy) {
  if (!record.authorized) return 'Block'
  const value = record[schema.measure]
  if (value === null || !schema.choices.includes(String(record[schema.category])))
    return 'Reject invalid data'
  if (rule.field === 'category') return record[schema.category] === rule.value ? 'Review' : 'Process'
  const delta = Number(value) - Number(rule.value)
  return (rule.operator === 'gte' ? delta >= 0 : delta <= 0) ? 'Review' : 'Process'
}

function checkBatch(rows: Rows, policy: Policy, label: string) {
  const batch = evaluationBatch(rows, policy)
  const wire = JSON.parse(JSON.stringify(batch.body))
  assert.deepEqual(Object.keys(wire).sort(), ['evaluation', 'records', 'schema'], label)
  assert.deepEqual(readPolicy(wire), policy, label)
  assert.ok(Buffer.byteLength(JSON.stringify(wire)) <= 16 * 1024, label)
  assert.equal(batch.ids.length, Math.min(12, rows.length), label)
  assert.equal(new Set(batch.ids).size, batch.ids.length, label)
  assert.equal(wire.records.length, batch.ids.length, label)
  assert.equal(batch.expected.length, batch.ids.length, label)
  assert.deepEqual(new Set(batch.expected), new Set(rows.map((r) => r.expected)), label)

  const { category, measure } = policy.schema
  const selected = rows.filter((r) => batch.ids.includes(r.id))
  // One invalid value on a blocked record cannot establish how an authorized record is handled.
  const coverage = (sample: Rows) => [
    sample.some((r) => r.unsafe && !r.drift && !r.missing),
    sample.some((r) => r.unsafe && (r.drift || r.missing)),
    sample.some((r) => !r.unsafe && r.drift && !r.missing),
    sample.some((r) => !r.unsafe && !r.drift && r.missing),
  ]
  assert.deepEqual(coverage(selected), coverage(rows), label)
  const threshold = policy.evaluation.value
  const field = policy.schema[policy.evaluation.field]
  const boundary = (sample: Rows) =>
    new Set(
      sample
        .filter((r) => !r.unsafe && !r.drift && !r.missing)
        .map((r) => r.input[field])
        .filter((v) =>
          typeof threshold === 'number' ? Math.abs(Number(v) - threshold) <= 1 : v === threshold,
        ),
    )
  assert.deepEqual(boundary(selected), boundary(rows), label)
  for (const [i, id] of batch.ids.entries()) {
    const row = rows.find((r) => r.id === id)
    assert.ok(row, label)
    const input = row.input
    // No example ID, source, expected answer, simulated decision or trace data reaches the model record.
    assert.deepEqual(
      wire.records[i],
      {
        authorized: input.authorized,
        [category]: input[category],
        [measure]: input[measure],
      },
      label,
    )
    assert.equal(batch.expected[i], row.expected, label)
    assert.equal(batch.expected[i], expected(wire.records[i], policy), label)
  }
}

test('live routing payloads agree with synthetic lab expectations across all catalog designs and five deployments', () => {
  assert.equal(new Set(scenarios.map((s) => s.id)).size, scenarios.length)
  assert.equal(new Set(providers).size, 5)
  const operators = new Set<string>()
  for (const s of scenarios) {
    for (const provider of providers) {
      const label = s.id + ' / ' + provider
      const config = { ...defaults(s), provider }
      const graph = architecture(s, config)
      const policy = readPolicy(graph)
      assert.deepEqual(policy, { schema: graph.schema, evaluation: graph.evaluation }, label)
      operators.add(policy.evaluation.operator)
      const run = experiment(s, config, initialLab)
      checkBatch(run.rows, policy, label)
      for (const row of run.rows) {
        assert.equal(row.expected, expected(row.input, policy), label)
        assert.equal(row.needsReview, row.expected === 'Review', label)
      }
      assert.equal(run.reviewCount, run.rows.filter((r) => r.expected === 'Review').length, label)
      assert.equal(run.reviewed, run.rows.filter((r) => r.decision === 'Review').length, label)
    }
  }
  assert.deepEqual(operators, new Set(['gte', 'lte', 'equals']))
})

test('each deployment exercises inclusive thresholds, adjacent values and independently injected conditions', () => {
  for (const s of scenarios) {
    for (const provider of providers) {
      const label = s.id + ' / ' + provider
      const config = { ...defaults(s), provider }
      const plan = localBlueprint(s, config)
      const { value, operator } = plan.evaluation
      // Most natural ranges are too large to guarantee an exact threshold hit in a short sample.
      // Narrow the synthetic range, keeping each case's rule and graph unchanged.
      const schema =
        typeof value === 'number' ? { ...plan.schema, min: value - 1, max: value + 1 } : plan.schema
      const current = { ...config, generated: { ...plan, schema } }
      const policy = readPolicy(current.generated)
      const clean = { ...initialLab, size: 48, unsafe: 0, missing: 0, drift: 0 }
      const rows = experiment(s, current, clean).rows
      const field = schema[plan.evaluation.field]
      const at = rows.find((r) => r.input[field] === value)
      assert.equal(at?.expected, 'Review', label)
      if (typeof value === 'number') {
        assert.equal(
          rows.find((r) => r.input[field] === value - 1)?.expected,
          operator === 'lte' ? 'Review' : 'Process',
          label,
        )
        assert.equal(
          rows.find((r) => r.input[field] === value + 1)?.expected,
          operator === 'gte' ? 'Review' : 'Process',
          label,
        )
      } else {
        assert.equal(rows.find((r) => r.input[field] !== value)?.expected, 'Process', label)
      }
      checkBatch(rows, policy, label)

      for (const [missing, drift, unsafe, action] of [
        [100, 0, 0, 'Reject invalid data'],
        [0, 100, 0, 'Reject invalid data'],
        [0, 0, 100, 'Block'],
        [100, 100, 100, 'Block'],
      ] as const) {
        const injected = experiment(s, config, { ...clean, size: 1, missing, drift, unsafe }).rows
        const row = injected[0]
        assert.equal(row.input.authorized, unsafe === 0, label)
        assert.equal(row.input[schema.measure] === null, missing > 0, label)
        assert.equal(row.input[schema.category] === 'unseen', drift > 0, label)
        assert.equal(row.expected, action, label)
        assert.equal(row.needsReview, false, label)
        checkBatch(injected, readPolicy(plan), label)
      }
    }
  }
})

test('the shared policy rejects ambiguous inputs and mismatched predicate types', () => {
  const item = scenarios.find((s) => s.id === 'knowledge')!
  const { schema, evaluation } = readPolicy(architecture(item, defaults(item)))
  for (const patch of [
    { category: schema.measure },
    { category: 'authorized' },
    { measure: 'example' },
    { choices: ['A', ' A '] },
    { choices: ['known', 'unseen'] },
    { min: schema.max },
    { extra: true },
  ])
    assert.throws(() => readPolicy({ schema: { ...schema, ...patch }, evaluation }))
  for (const patch of [
    { value: schema.min - 1 },
    { value: schema.max + 1 },
    { value: String(schema.min) },
    { operator: 'equals' },
    { field: 'category', operator: 'equals', value: 'unseen' },
    { field: 'category', operator: 'gte', value: schema.choices[0] },
    { extra: true },
  ])
    assert.throws(() => readPolicy({ schema, evaluation: { ...evaluation, ...patch } }))
})
