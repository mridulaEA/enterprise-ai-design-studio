import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Reconciliation, reconcileBilling, varianceUsd } from '../src/Reconciliation'

const traceId = '1234567890abcdef1234567890abcdef'
const other = 'f'.repeat(32)
const line = { traceId, lineId: 'base-1', amountUsd: 0.1 }
const file = (lines: unknown[], patch = {}) =>
  JSON.stringify({ version: 1, currency: 'USD', lines, ...patch })
const read = (lines: unknown[], patch = {}) => reconcileBilling(file(lines, patch), traceId)

test('include only the selected trace, sum small charges, and return no line or customer data', () => {
  const lines = [
    line,
    { ...line, traceId: other, lineId: 'other', amountUsd: 20 },
    { ...line, lineId: 'step:2', amountUsd: 0.2 },
    { ...line, lineId: 'fee', amountUsd: 0.000000001 },
  ]
  assert.deepEqual(read(lines), { matchedLines: 3, totalUsd: 0.300000001 })
  assert.deepEqual(reconcileBilling(file(lines), other), { matchedLines: 1, totalUsd: 20 })
  assert.deepEqual(read(lines.toReversed()), read(lines))
})

test('a zero charge is valid, an absent trace is unknown, and the estimate can be missing', () => {
  assert.deepEqual(read([{ ...line, amountUsd: 0 }]), { matchedLines: 1, totalUsd: 0 })
  assert.throws(() => read([{ ...line, traceId: other }]), /No billing lines match/)
  assert.equal(varianceUsd(0.3, 0.1 + 0.2), 0)
  assert.equal(varianceUsd(0.01, 0.02), -0.01)
  assert.equal(varianceUsd(0.000000001, 0), 0.000000001)
  for (const estimate of [null, Number.NaN, Infinity, -1]) assert.equal(varianceUsd(1, estimate), null)
})

test('reject duplicate IDs anywhere in the file and malformed unmatched items before reporting totals', () => {
  assert.throws(() => read([line, line]), /Duplicate/)
  assert.throws(() => read([line, { ...line, traceId: other }]), /Duplicate/)
  assert.throws(() => read([line, { ...line, traceId: other, lineId: 'other', amountUsd: -1 }]))
  for (const id of ['', 'a'.repeat(97), ' 1', 'a/b', 1])
    assert.throws(() => read([{ ...line, lineId: id }]))
  for (const id of ['not-a-trace', '0'.repeat(32), traceId.toUpperCase()]) {
    assert.throws(() => read([{ ...line, traceId: id }]))
    assert.throws(() => reconcileBilling(file([line]), id))
  }
})

test('require exact fields, schema version, currency and bounded positive or zero dollar amounts', () => {
  for (const currency of ['EUR', 'usd', null, ['USD']]) assert.throws(() => read([line], { currency }))
  for (const patch of [{ tenant: 'omit' }, { version: '1' }, { version: 2 }, { lines: null }])
    assert.throws(() => read([line], patch))
  for (const extra of [{ tenant: 'omit' }, { currency: 'EUR' }, { user: 'omit' }])
    assert.throws(() => read([{ ...line, ...extra }]))
  for (const amountUsd of ['0.002', -0.1, null, true, 1e-10, 1_000_001])
    assert.throws(() => read([{ ...line, amountUsd }]))
  assert.throws(() => reconcileBilling(file([line]).replace('0.1', '1e999'), traceId))
  assert.throws(() => read([line, { ...line, lineId: 'huge', amountUsd: 1_000_000 }]), /total/)
})

test('bound line count and encoded bytes, with sanitized errors for invalid JSON', () => {
  assert.throws(() => read([]))
  const lines = Array.from({ length: 1000 }, (_, i) => ({ ...line, lineId: String(i) }))
  assert.deepEqual(read(lines), { matchedLines: 1000, totalUsd: 100 })
  assert.throws(() => read([...lines, line]), /1,000 billing lines/)
  assert.throws(() => reconcileBilling('€'.repeat(100_000), traceId), /256 KiB/)
  assert.throws(() => reconcileBilling('{"secret-user-input":', traceId), {
    message: 'The billing file must be valid JSON.',
  })
})

test('initial component offers a local file action and a trace-specific example without a billed result', () => {
  const html = renderToStaticMarkup(createElement(Reconciliation, { traceId, estimateUsd: null }))
  assert.match(html, /Import billing JSON/)
  assert.match(html, /type="file"/)
  assert.match(html, new RegExp(traceId))
  assert.doesNotMatch(html, /Reconciled total|<form|https?:\/\//)
})
