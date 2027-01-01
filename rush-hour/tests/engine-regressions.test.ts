import { describe, expect, it } from 'vitest'
import { assess, tokensPerCall, type Assessment } from '../src/engine/model.ts'
import { meets } from '../src/engine/simulate.ts'
import { quality } from '../src/engine/evals.ts'
import { businessCase, terms } from '../src/engine/finance.ts'
import { controls } from '../src/engine/governance.ts'
import { chanceOfWaiting } from '../src/engine/queueing.ts'
import { of, plain, run, TARGETS } from './helpers.ts'

const rag = 'bank-rm-copilot'
const gateway = 'soft-saas'
const tpm = (a: Assessment) => a.uses.filter(x => x.kind === 'tokens').reduce((total, x) => total + x.used, 0)

describe('request outcomes and evidence', () => {
  it('keeps the Erlang C result for small queues and handles a very large projected fleet', () => {
    expect(chanceOfWaiting(2, 1)).toBeCloseTo(1 / 3, 12)
    expect(chanceOfWaiting(10_000_000_000, 7_000_000_000)).toBe(0)
  })

  it.each(['errors', 'down'] as const)('takes the model path after cache %s', kind => {
    const d = plain(rag, 'aws', { cacheHit: 0.8, retries: 0 })
    const r = run(rag, d, { requests: 400, faults: [{ part: 'cache', kind, by: 1, from: 0, to: 1 }] })
    expect(r.parts.cache.failed).toBeGreaterThan(200)
    expect(r.parts.llm.calls).toBeGreaterThanOrEqual(r.ok)
    for (const t of r.traces.filter(t => t.outcome === 'ok')) {
      expect(t.spans.find(x => x.part === 'cache')?.cacheResult).toBe('error')
      expect(t.spans.some(x => x.part === 'llm' && x.ok)).toBe(true)
    }
  })

  it('preserves asynchronous accounting on a real cache hit', () => {
    const { s, p } = of(rag), d = plain(rag, 'aws', { cacheHit: 1 })
    const r = run(rag, d, { requests: 250 }), a = assess(s, p, d)
    expect(r.traces.some(t => t.spans.some(x => x.cacheResult === 'hit'))).toBe(true)
    expect(r.parts.trace.calls).toBeGreaterThanOrEqual(r.ok)
    expect(a.parts.get('trace')!.perRequest).toBe(1)
    expect(a.parts.get('llm')!.perRequest).toBe(0)
  })

  it('chooses one answerer and keeps the split in the priced plan', () => {
    const { s, p } = of(gateway), d = plain(gateway)
    const a = assess(s, p, d), r = run(gateway, d, { requests: 800 })
    const calls = r.parts.helper.calls + r.parts.llm.calls
    expect(r.parts.helper.calls / calls).toBeCloseTo(0.4, 1)
    expect(a.parts.get('helper')!.perRequest).toBeCloseTo(0.4)
    expect(a.parts.get('llm')!.perRequest).toBeCloseTo(0.6)
    const successes = r.traces.filter(t => t.outcome === 'ok')
    expect(successes.length).toBeGreaterThan(50)
    for (const t of successes) {
      expect(t.spans.filter(x => ['llm', 'helper'].includes(x.part) && x.ok)).toHaveLength(1)
    }
    const single = { ...d, removed: ['helper'] }
    expect(assess(s, p, single).parts.get('llm')!.perRequest).toBe(1)
    const fallback = run(gateway, single)
    expect(fallback.parts.llm.calls).toBeGreaterThanOrEqual(fallback.ok)
  })

  it('keeps partial checks distinct from verified redaction', () => {
    const { s, p } = of(gateway), d = plain(gateway)
    const a = assess(s, p, d), r = run(gateway, d)
    const list = controls(a, new Set(['less', 'guard']), r)
    const guard = list.find(c => c.id === 'guard')!
    expect(guard.state).toBe('part')
    expect(guard.coverage).toMatchObject({ input: 0.8, output: 0 })
    const sample = guard.coverage!.sampled!
    expect(sample.input).toBeGreaterThan(0)
    expect(sample.input).toBeLessThan(sample.total)
    expect(sample.output).toBe(0)
    expect(guard.evidence).toContain(sample.input + '/' + sample.total)
    expect(list.find(c => c.id === 'less')).toMatchObject({ state: 'part', declared: true })
    const full = of(rag), checked = controls(assess(full.s, full.p, plain(rag)), new Set(), run(rag, plain(rag)))
    expect(checked.find(c => c.id === 'guard')).toMatchObject({ state: 'in', coverage: { input: 1, output: 1 } })
    expect(checked.find(c => c.id === 'less')?.state).not.toBe('in')
  })

  it('reconciles primary and standby attempts, including failed standby calls', () => {
    const d = plain(rag, 'aws', { spare: true, retries: 0 })
    const r = run(rag, d, { requests: 400, faults: [{ part: 'llm', kind: 'down', from: 0, to: 1 }] })
    const stats = r.parts.llm
    expect(stats.attempts).toBe(2 * stats.calls)
    expect(stats.failed).toBe(stats.attempts - r.ok)
    expect(r.traces[0]!.spans.filter(x => x.part === 'llm')).toMatchObject([{ ok: false }, { standby: true, ok: true }])
  })

  it.each([{ seconds: 0 }, { seconds: 0.000001 }, { requests: 0 }])('does not pass an empty run %o', options => {
    const r = run(rag, plain(rag), options)
    expect(r.requests).toBe(0)
    expect(r.okRate).toBe(0)
    expect(Number.isFinite(r.goodput)).toBe(true)
    expect(meets(r, of(rag).s)).toBe(false)
    expect(r.story.join(' ')).toContain('Untested')
  })
})

describe('product-aware billing, capacity and quality', () => {
  it.each(TARGETS)('uses one quota and score when routing to the pinned product on %s', target => {
    const { s, p } = of(rag)
    const base = assess(s, p, plain(rag, target, { tier: 'small' }))
    const products = { llm: base.parts.get('llm')!.product.id }
    const routed = plain(rag, target, { tier: 'large', smallShare: 0.8 }, { products })
    const after = assess(s, p, routed)
    expect(after.tech).toBeCloseTo(base.tech, 6)
    expect(tpm(after)).toBeCloseTo(tpm(base), 6)
    expect(quality(s, p, routed)).toEqual(quality(s, p, base.design, base))
    expect(run(rag, routed, { requests: 200 }).parts.llm).toEqual(run(rag, base.design, { requests: 200 }).parts.llm)
  })

  it('routes to two real destinations using their rates, limits and service times', () => {
    const { s, p } = of(rag)
    const at = (smallShare: number) => assess(s, p, plain(rag, 'aws', { tier: 'large', smallShare }))
    const large = at(0), split = at(0.4), small = at(1)
    expect(tpm(split)).toBeCloseTo(tpm(large), 6)
    expect(split.uses.filter(x => x.kind === 'tokens')).toHaveLength(2)
    expect(split.byPart.get('llm')).toBeCloseTo(0.6 * large.byPart.get('llm')! + 0.4 * small.byPart.get('llm')!, 6)
    const destinations = split.parts.get('llm')!.destinations!
    const spans = run(rag, split.design).traces.flatMap(t => t.spans.filter(x => x.part === 'llm'))
    expect(new Set(spans.map(x => x.product))).toEqual(new Set(destinations.map(x => x.product.id)))
    const score = (a: Assessment) => quality(s, p, a.design, a)[0]!.expected
    expect(score(split)).toBeCloseTo(0.6 * score(large) + 0.4 * score(small))
  })

  it('pools the helper and main calls by product, charging their different token counts', () => {
    const { s, p } = of(gateway)
    const a = assess(s, p, plain(gateway, 'aws', { tier: 'small', helperTier: 'small' }))
    expect(a.uses.filter(x => x.kind === 'tokens')).toHaveLength(1)
    const models = [...a.parts.values()].filter(x => x.kind === 'model')
    expect(tpm(a)).toBeCloseTo(models.reduce((sum, x) => sum + x.vars.peak! * 60 * tokensPerCall(x, a.design.knobs), 0))
    expect(models[0]!.tokens).toBe(models[1]!.tokens)
  })

  it.each([0, 0.1, 0.5, 1])('reconciles provisioned costs and cash flows at %s adoption', adoption => {
    const id = 'gov-sovereign', { s, p } = of(id), d = plain(id)
    const a = assess(s, p, d)
    const repriced = (share: number) => assess(s, p, { ...d, load: share }).tech
    const t = { ...terms(s, p, d), adoption, ramp: 2, realised: 0, costOfMistake: 0, training: 0, supportPeople: 0 }
    const c = businessCase(a, t)
    expect(c.parts.tech).toBeCloseTo(repriced(adoption), 6)
    expect(c.parts.tech).toBeGreaterThan(0)
    expect(c.flows[1]).toBeCloseTo(-repriced(adoption / 2) - c.parts.people / 2, 6)
    expect(c.flows[2]).toBeCloseTo(-c.monthlyCost, 6)
  })
})
