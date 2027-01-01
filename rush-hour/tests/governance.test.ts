import { describe, expect, it } from 'vitest'
import { review } from '../src/engine/board.ts'
import { runEvals } from '../src/engine/evals.ts'
import { attack, CONTROL_LIST, controls, held, materials, readiness, riskTier } from '../src/engine/governance.ts'
import { assess } from '../src/engine/model.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { patternById } from '../src/library/patterns.ts'
import { evidence, of, plain } from './helpers.ts'

const tier = (id: string) => { const { s, p } = of(id); return riskTier(s, p) }
describe('a first reading of the EU AI Act', () => {
  it('treats decisions about credit as likely high risk, with the later date', () => { const t = tier('sec-highrisk'); expect(t.risk).toBe('high'); expect(t.from?.date).toBe('2027-12-02'); expect(t.duties.map((d) => d.ref).join()).toContain('Article 27') })
  it('gives AI inside regulated products its own date', () => { const s = scenarios.filter((x) => x.rule3 === 'product-safety'); expect(s.length).toBeGreaterThan(0); for (const x of s) { const t = riskTier(x, patternById.get(x.pattern)!); if (t.risk === 'high') expect(t.from?.date).toBe('2028-08-02') } })
  it('asks a public chat to say that it is AI', () => { const t = tier('bank-dispute'); expect(t.risk).toBe('limited'); expect(t.duties[0]!.ref).toBe('Article 50(1)') })
  it('leaves an internal tool alone', () => expect(tier('corp-invoices').risk).toBe('minimal'))
  it('never claims to be legal advice', () => { for (const s of scenarios) expect(riskTier(s, patternById.get(s.pattern)!).name).toMatch(/Likely|Close|Duty|Few/) })
})
describe('safeguards', () => {
  const a = (d = plain('bank-dispute')) => assess(of('bank-dispute').s, of('bank-dispute').p, d)
  it('have their own ids, and each is tied to at least one framework', () => { expect(new Set(CONTROL_LIST.map((c) => c.id)).size).toBe(CONTROL_LIST.length); for (const c of CONTROL_LIST) expect(Boolean(c.nist && c.iso), c.id).toBe(true) })
  it('are read from the design, not from a tick box', () => {
    const before = controls(a()), after = controls(a(plain('bank-dispute', 'aws', { idempotent: true })))
    expect(before.find((c) => c.id === 'twice')?.state ?? before.find((c) => /twice/i.test(c.title))?.state).toBe('out')
    expect(after.find((c) => /twice/i.test(c.title))?.state).toBe('in'); expect(readiness(after)).toBeGreaterThan(readiness(before))
  })
  it('fall when a part that held them is taken out', () => { const full = held(controls(a())), less = held(controls(a(plain('bank-dispute', 'aws', {}, { removed: ['guard', 'policy', 'approval'] })))); expect(less.size).toBeLessThan(full.size) })
  it('let an attack through only when the layers are gone', () => {
    const hidden = (d = plain('bank-dispute')) => attack(a(d)).find((x) => x.id === 'injection' || /hidden/i.test(x.title))!
    expect(hidden().outcome).not.toBe('through'); const bare = hidden(plain('bank-dispute', 'aws', {}, { removed: ['guard', 'policy', 'approval'] }))
    expect(bare.gets).toBeGreaterThan(hidden().gets); expect(bare.outcome).toBe('through')
  })
  it('list what the agent is made of', () => { const m = materials(a()); expect(JSON.stringify(m)).toContain('Card system'); expect(JSON.stringify(m)).toContain('Claude Haiku 5.5') })
})
describe('the review board', () => {
  it('sends a bare design back, and every no comes with a way to change it', () => { const e = evidence('bank-dispute', plain('bank-dispute')); expect(e.board.decision).toBe('sent back'); expect(e.board.members).toHaveLength(9); for (const m of e.board.members.filter((x) => x.vote === 'no')) expect(m.points.some((p) => p.blocks && p.fix), m.role).toBe(true) })
  it('can be won over when the sample supports every score', () => {
    const d = plain('bank-dispute', 'aws', { spare: true, breaker: true, idempotent: true, regional: true, quotaStep: 1, capStep: 1, promptCache: 0.9, tuning: 7 })
    const e = evidence('bank-dispute', d, new Set(CONTROL_LIST.map(c => c.id)))
    // A perfect score on 200 cases still leaves the Wilson bound too low.
    expect(e.evals.results.some(r => r.score === 100 && r.verdict === 'unproven')).toBe(true)
    expect(e.board.decision).toBe('sent back')
    const evals = runEvals(e.a.scenario, e.a.pattern, e.a, { scale: 4 })
    expect(evals.gate).toBe('open')
    expect(review({ ...e, evals }).decision).not.toBe('sent back')
  })
  it('scores between nothing and a hundred', () => { for (const id of ['bank-dispute', 'corp-invoices', 'power-grid', 'ev-release']) { const g = evidence(id, plain(id)).grades; expect(g.total).toBeGreaterThanOrEqual(0); expect(g.total).toBeLessThanOrEqual(100); expect(g.list).toHaveLength(5) } })
})
