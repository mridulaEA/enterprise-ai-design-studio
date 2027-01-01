import { describe, expect, it } from 'vitest'
import { assess, near, newDesign, secs } from '../src/engine/model.ts'
import { meets, shapeAt } from '../src/engine/simulate.ts'
import { of, plain, run } from './helpers.ts'

describe('a run', () => {
  it('is the same every time for the same settings, and different with other luck', () => {
    const d = plain('bank-dispute'), a = run('bank-dispute', d), b = run('bank-dispute', d), c = run('bank-dispute', d, { seed: 8 })
    expect(JSON.stringify(b)).toBe(JSON.stringify(a)); expect(c.p95).not.toBe(a.p95)
  })
  it.each(['bank-dispute', 'corp-invoices', 'bank-fraud', 'rel-launch', 'gov-sovereign', 'power-outage'])('loses nobody: in %s every request ends one way or another', (id) => {
    const { s, p } = of(id), r = run(id, newDesign(s, p))
    expect(r.ok + r.late + r.failed + r.limited).toBe(r.requests)
    expect(r.moments.reduce((n, m) => n + m.ok + m.bad, 0)).toBe(r.requests)
    expect(r.p50).toBeLessThanOrEqual(r.p95); expect(r.p95).toBeLessThanOrEqual(r.p99)
  })
  it('takes longer as it gets busier, and then starts to fail', () => {
    const { s, p } = of('corp-assistant'), full = assess(s, p, plain('corp-assistant')).breaksAt
    const calm = run('corp-assistant', plain('corp-assistant')), over = run('corp-assistant', plain('corp-assistant', 'aws', {}, { load: full * 3 }))
    expect(meets(calm, s)).toBe(true); expect(over.okRate).toBeLessThan(0.8); expect(over.limited).toBeGreaterThan(0)
  })
  it('follows a sample in very busy systems, and says how many each one stands for', () => {
    const r = run('power-grid', plain('power-grid', 'aws', {}, { load: 60 })), calm = run('bank-dispute', plain('bank-dispute'))
    expect(r.requests).toBeLessThan(14_000); expect(r.each).toBeGreaterThan(40); expect(calm.each).toBe(1)
    expect(r.offered).toBeGreaterThan(40_000) // the real rate, not the sampled one
  })
  it('agrees with the estimate when nothing is wrong', () => { for (const id of ['soft-support', 'bank-dispute', 'corp-hr']) { const { s, p } = of(id), d = plain(id), guess = assess(s, p, d).latency.mean, seen = run(id, d, { requests: 4000 }).mean; expect(Math.abs(seen - guess) / guess, id).toBeLessThan(0.25) } })
})
describe('when something fails', () => {
  const lost = (by = 0.35) => ({ faults: [{ part: 'system', kind: 'errors' as const, from: 0.15, to: 0.9, by }] })
  it('retries pay twice, and a number on each action stops that', () => {
    expect(run('bank-dispute', plain('bank-dispute', 'aws', {}, lost())).duplicates).toBeGreaterThan(5)
    expect(run('bank-dispute', plain('bank-dispute', 'aws', { idempotent: true }, lost())).duplicates).toBe(0)
  })
  it('a second vendor carries the service through an outage', () => {
    const down = { faults: [{ part: 'llm', kind: 'down' as const, from: 0.35, to: 0.55 }] }, { s } = of('soft-support')
    const alone = run('soft-support', plain('soft-support', 'aws', {}, down)), two = run('soft-support', plain('soft-support', 'aws', { spare: true }, down))
    expect(meets(alone, s)).toBe(false); expect(two.okRate).toBeGreaterThan(0.99)
  })
  it('a standby copy covers for a part that is down', () => {
    const down = { faults: [{ part: 'vector', kind: 'down' as const, from: 0.3, to: 0.6 }] }
    expect(run('soft-support', plain('soft-support', 'aws', {}, down)).okRate).toBeLessThan(0.9)
    expect(run('soft-support', plain('soft-support', 'aws', { standby: ['vector'] }, down)).okRate).toBeGreaterThan(0.99)
  })
  it('a queue keeps the work that a crash would lose', () => {
    const bad = { faults: [{ part: 'ocr', kind: 'errors' as const, from: 0.1, to: 0.5, by: 0.6 }] }, { p } = of('corp-invoices'), queue = Object.keys(p.parts).find((k) => p.parts[k]!.kind === 'queue')!
    const kept = run('corp-invoices', plain('corp-invoices', 'aws', {}, bad)), lostWork = run('corp-invoices', plain('corp-invoices', 'aws', {}, { ...bad, removed: [queue] }))
    expect(kept.okRate).toBeGreaterThan(lostWork.okRate)
  })
  it('a job with no limit on steps sometimes goes round in circles', () => {
    const free = run('fin-agent-budget', plain('fin-agent-budget', 'aws', { stepCap: 0 })), held = run('fin-agent-budget', plain('fin-agent-budget'))
    expect(free.p99).toBeGreaterThan(held.p99 * 1.3)
  })
  it('tells the story in time order, from its own numbers', () => {
    const r = run('soft-support', plain('soft-support', 'aws', {}, { faults: [{ part: 'vector', kind: 'down', from: 0.3, to: 0.6 }] }))
    expect(r.story.some((l) => /stopped answering/.test(l))).toBe(true); expect(r.story.at(-1)).toContain(`${(r.okRate * 100).toFixed(1)}%`)
  })
})
describe('traffic and figures', () => {
  it('keeps the average load close to what was asked for, whatever the shape', () => { for (const s of ['steady', 'spike', 'ramp', 'bursty'] as const) { const avg = Array.from({ length: 1000 }, (_, i) => shapeAt(s, (i + 0.5) / 1000)).reduce((a, b) => a + b, 0) / 1000; expect(avg, s).toBeGreaterThan(0.9); expect(avg, s).toBeLessThan(1.35) } })
  it('shows enough figures to tell a result from its goal', () => { expect(secs(18.3)).toBe(secs(18)); expect(near(18.3, 18)).toBe('18.3 s'); expect(near(17, 18)).toBe('17 s'); expect(near(18.004, 18)).toBe('18.004 s'); expect(near(0.1004, 0.1)).toBe('100.4 ms') })
})
