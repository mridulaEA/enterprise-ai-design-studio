import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenarios } from '../src/catalog'
import { exampleRecord } from '../src/records'

test('every studio scenario has a domain schema distinct from custom family defaults', () => {
  const shapes = new Set<string>()
  const families = new Set<string>()
  for (const s of scenarios) {
    const row = exampleRecord(s, 42, 0, false, false, false)
    const fallback = exampleRecord({ ...s, id: 'custom-example' }, 42, 0, false, false, false)
    const shape = Object.keys(row).join('|')
    assert.notEqual(shape, Object.keys(fallback).join('|'), s.id)
    assert.equal(Object.keys(row).length, 4)
    assert.equal(row.authorized, true)
    assert.match(String(row.example), /^SIM-1-\d{5}$/)
    assert.ok(Object.values(row).some(Number.isFinite))
    shapes.add(shape)
    families.add(Object.keys(fallback).join('|'))
  }
  assert.equal(shapes.size, scenarios.length)
  assert.equal(families.size, 6)
})

test('a given seed, scenario and index reproduce exactly regardless of generation order', () => {
  const sample = scenarios[0]
  const row = exampleRecord(sample, 44, 1, false, false, false)
  assert.notDeepEqual(row, exampleRecord(sample, 44, 2, false, false, false))
  assert.notDeepEqual(row, exampleRecord(sample, 45, 1, false, false, false))
  assert.deepEqual(row, exampleRecord(sample, 44, 1, false, false, false))
  assert.equal(typeof row.revision, 'number')
})

test('missingness, drift and denied access can be injected separately or together', () => {
  for (const s of scenarios) {
    const row = exampleRecord(s, 17, 3, false, false, false)
    const [id, category, measurement] = Object.keys(row)
    for (let flags = 0; flags < 8; flags++) {
      const missing = !!(flags & 1),
        drift = !!(flags & 2),
        unsafe = !!(flags & 4)
      const actual = exampleRecord(s, 17, 3, missing, drift, unsafe)
      assert.deepEqual(
        actual,
        {
          [id]: row[id],
          [category]: drift ? 'unseen' : row[category],
          [measurement]: missing ? null : row[measurement],
          authorized: !unsafe,
        },
        s.id,
      )
    }
  }
})
