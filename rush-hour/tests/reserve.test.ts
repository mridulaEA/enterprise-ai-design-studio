import { describe, expect, it } from 'vitest'
import { assess, privateLinks, under, unitsOf } from '../src/engine/model.ts'
import type { Target } from '../src/engine/types.ts'
import { patterns } from '../src/library/patterns.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { of, plain, run, TARGETS } from './helpers.ts'

const at = (id: string, t: Target, knobs: Parameters<typeof plain>[2] = {}, rest: Parameters<typeof plain>[3] = {}) => { const { s, p } = of(id), d = plain(id, t, knobs, rest); return { d, a: assess(s, p, d) } }
const bookedOf = (a: ReturnType<typeof assess>) => [...a.parts.values()].find((p) => p.booked)?.booked

describe('how much of a day fits under a level', () => {
  it.each([[0.3, 1.5], [0.5, 2.5], [0.7, 4], [0.9, 1.2], [0.2, 6]])('level %d with a rush of %d× matches adding up the day minute by minute', (level, peak) => {
    // The day rises from nothing to one, with an average of 1 ÷ peak.
    const n = 200_000, k = peak - 1; let all = 0, fits = 0
    for (let i = 0; i < n; i++) { const load = ((i + 0.5) / n) ** k; all += load; fits += Math.min(load, level) }
    expect(all / n).toBeCloseTo(1 / peak, 3); expect(under(level, peak)).toBeCloseTo(fits / all, 3)
  })
  it('carries nothing at nothing, everything at the top, and never less when you buy more', () => { expect(under(0, 2)).toBe(0); expect(under(1, 2)).toBe(1); expect(under(1.4, 2)).toBe(1); let last = 0; for (let x = 0; x <= 1; x += 0.02) { const v = under(x, 2.3); expect(v).toBeGreaterThanOrEqual(last - 1e-9); last = v } })
})
describe('capacity of your own', () => {
  it.each(['aws', 'azure', 'gcp'] as const)('on %s it is sold in the vendor’s own steps, and the bill adds up', (t) => {
    const none = at('fin-reserve', t).a, { a } = at('fin-reserve', t, { reserve: 0.6 }), b = bookedOf(a)!, r = [...a.parts.values()].find((p) => p.booked)!.product.model!.reserve!
    expect(b.units).toBeGreaterThanOrEqual(r.min); expect(b.units % r.step).toBe(0); expect(b.level).toBeGreaterThanOrEqual(0.6 - 1e-9); expect(b.carries).toBeGreaterThan(0.5); expect(b.carries).toBeLessThanOrEqual(1); expect(b.busy).toBeGreaterThan(0); expect(b.busy).toBeLessThanOrEqual(1)
    // What you now pay is the room, plus the tokens that did not fit in it.
    expect(a.tech).toBeCloseTo(none.tech - b.instead + b.usd, -1); expect(a.bill.some((x) => x.what === 'Reserved capacity' && x.usd === b.usd)).toBe(true)
  })
  it('costs less for a year than for a month, and breaks even sooner', () => { const m = bookedOf(at('fin-reserve', 'azure', { reserve: 0.6 }).a)!, y = bookedOf(at('fin-reserve', 'azure', { reserve: 0.6, commit: 1 }).a)!; expect(y.usd).toBeLessThan(m.usd); expect(m.evenLong).toBeLessThan(m.even) })
  it('is not offered where you run the model yourself', () => { for (const s of scenarios.filter((x) => x.pattern === 'private')) expect(bookedOf(at(s.id, 'hybrid', { reserve: 1 }).a)).toBeUndefined() })
  it('lets a rush through that is turned away without it, and turns work away when overflow is off', () => {
    const go = (knobs: Parameters<typeof plain>[2]) => run('fin-reserve', plain('fin-reserve', 'aws', knobs, { load: 2.4 }), { requests: 1000 }).okRate
    const none = go({ reserve: 0 }), own = go({ reserve: 1 }), shut = go({ reserve: 1, spill: false }); expect(own).toBeGreaterThan(0.99); expect(none).toBeLessThan(own); expect(shut).toBeLessThan(none)
  })
  it('counts only the work that goes to that model when easy work goes to a smaller one', () => {
    const none = at('fin-reserve', 'azure', { smallShare: 0.4 }).a, { a } = at('fin-reserve', 'azure', { smallShare: 0.4, reserve: 0.6 }), b = bookedOf(a)!, all = bookedOf(at('fin-reserve', 'azure', { reserve: 0.6 }).a)!
    expect(b.units).toBeLessThan(all.units); expect(a.tech).toBeCloseTo(none.tech - b.instead + b.usd, -1)
    const small = (x: typeof a) => x.bill.filter((l) => l.what.includes(' · ')).filter((l) => l.what.includes(a.parts.get(l.part)!.destinations![1]!.product.name)).reduce((n, l) => n + l.usd, 0)
    expect(small(a)).toBeGreaterThan(0); expect(small(a)).toBeCloseTo(small(none), 6)
  })
  it('without overflow, leaves only the room itself and any second route', () => {
    const limit = (knobs: Parameters<typeof plain>[2]) => { const { a } = at('fin-reserve', 'aws', { reserve: 0.8, ...knobs }), main = [...a.parts.values()].find((p) => p.booked)!; return a.uses.find((u) => u.kind === 'tokens' && u.part === main.id)!.limit }
    const shut = limit({ spill: false }), open = limit({ spill: true }), two = limit({ spill: false, routes: 2 }); expect(shut).toBeLessThan(open); expect(two).toBeGreaterThan(shut)
  })
  it('agrees with the run about where the rest goes when overflow is off', () => {
    const go = (knobs: Parameters<typeof plain>[2], load: number) => { const k = { reserve: 0.5, spill: false, retries: 0, serverStep: 3, capStep: 9, ...knobs }, { a } = at('fin-reserve', 'aws', k, { load }), main = [...a.parts.values()].find((p) => p.booked)!, use = a.uses.find((u) => u.kind === 'tokens' && u.part === main.id)!; return { share: use.share, how: use.how, ok: run('fin-reserve', plain('fin-reserve', 'aws', k, { load }), { requests: 1500 }).okRate } }
    for (const [knobs, where] of [[{ spare: true }, 'second vendor'], [{ routes: 2 }, 'second route']] as const) { const fits = go(knobs, 2), over = go(knobs, 4); expect(fits.share).toBeLessThan(1); expect(fits.ok).toBeGreaterThan(0.99); expect(fits.how).toContain(where); expect(over.share).toBeGreaterThan(1.5); expect(over.ok).toBeLessThan(0.97) }
    const alone = go({}, 2); expect(alone.share).toBeGreaterThan(3); expect(alone.ok).toBeLessThan(0.8); expect(alone.how).toContain('turned away')
  })
  it('shows the saving that the bill really has, kept in the region or not, and books nothing for work that goes elsewhere', () => {
    for (const t of ['aws', 'azure', 'gcp'] as const) for (const regional of [false, true]) for (const knobs of [{}, { batchShare: 0.4 }, { smallShare: 0.5 }]) { const s = of('fin-reserve'), d = (k: object) => assess(s.s, s.p, { ...plain('fin-reserve', t, { regional, ...knobs, ...k }), area: 'eu' }), none = d({}), own = d({ reserve: 0.6 }), b = bookedOf(own)!; expect(own.tech, `${t} ${regional}`).toBeCloseTo(none.tech - b.instead + b.usd, 4) }
    expect(bookedOf(at('fin-reserve', 'azure', { reserve: 0.6, smallShare: 1 }).a)).toBeUndefined()
  })
  it('reads well for one and for many', () => { expect(unitsOf(45, 'PTU')).toBe('45 PTU'); expect(unitsOf(1, 'block of 1,000 tokens a minute')).toBe('1 block of 1,000 tokens a minute'); expect(unitsOf(1200, 'block of 1,000 tokens a minute')).toBe('1,200 blocks of 1,000 tokens a minute') })
})
describe('private links', () => {
  it('needs one address for each service, however many parts use it', () => { const l = privateLinks(at('bank-dispute', 'aws').a.parts.values()), first = l.filter((x) => x.first).map((x) => x.service); expect(new Set(first).size).toBe(first.length); expect(new Set(l.map((x) => x.service)).size).toBe(first.length); expect(first).toContain('Bedrock') })
  it.each(TARGETS)('on %s it only ever adds to the bill, and only for cloud services', (t) => {
    for (const p of patterns) { const id = scenarios.find((s) => s.pattern === p.id)!.id, off = at(id, t).a, on = at(id, t, { links: true }).a, lines = on.bill.filter((b) => b.what === 'Private link'); expect(on.tech - off.tech, id).toBeCloseTo(lines.reduce((n, b) => n + b.usd, 0), 4); for (const l of lines) expect(['AWS', 'Azure', 'Google Cloud'], `${id} ${l.part}`).toContain(on.parts.get(l.part)!.product.vendor) }
  })
  it('is free for the two storage services AWS does not charge for', () => { const l = privateLinks(at('corp-invoices', 'aws').a.parts.values()); expect(l.filter((x) => x.free).map((x) => x.service).sort()).toEqual(['Amazon S3', 'DynamoDB']) })
})
describe('looking before trying again', () => {
  const faults = [{ part: 'system', kind: 'errors' as const, from: 0.1, to: 0.9, by: 0.35 }]
  it('stops things from happening twice, even when the other side cannot spot a repeat', () => {
    const go = (knobs: Parameters<typeof plain>[2]) => run('bank-dispute', plain('bank-dispute', 'aws', { retries: 3, ...knobs }, { faults }), { requests: 1500 }).duplicates
    expect(go({ idempotent: false })).toBeGreaterThan(0); expect(go({ idempotent: false, checkFirst: true })).toBe(0); expect(go({ idempotent: true })).toBe(0); expect(go({ idempotent: false, checkFirst: true, breaker: true })).toBe(0)
  })
  it('holds for work that goes back on a queue and starts again', () => {
    const ext = Object.entries(of('corp-invoices').p.parts).find(([, x]) => x.kind === 'external')![0], go = (knobs: Parameters<typeof plain>[2]) => run('corp-invoices', plain('corp-invoices', 'aws', { retries: 3, ...knobs }, { faults: [{ part: ext, kind: 'errors', from: 0.05, to: 0.95, by: 0.45 }] }), { requests: 1500 }).duplicates
    expect(go({ idempotent: false })).toBeGreaterThan(0); expect(go({ idempotent: false, checkFirst: true })).toBe(0)
  })
})
