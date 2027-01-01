import { describe, expect, it } from 'vitest'
import { challengesFor } from '../src/engine/challenges.ts'
import { runEvals } from '../src/engine/evals.ts'
import { attack, guardCoverage } from '../src/engine/governance.ts'
import { assess } from '../src/engine/model.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { evidence, of, plain } from './helpers.ts'

describe('evidence for scenario challenges', () => {
  it('credits the configured fraction of each guard direction', () => {
    const id = 'soft-saas'
    const { s, p } = of(id)
    const a = assess(s, p, plain(id))
    expect(guardCoverage(a)).toEqual({ input: 0.8, output: 0 })
    const attacks = attack(a)
    const input = attacks.find(x => x.id === 'hidden')!.layers.find(l => l.part === 'guard')!
    expect(input.on).toBe(true)
    expect(input.stops).toBeCloseTo(0.7 * 0.8)
    const output = attacks.find(x => x.id === 'output')!
    expect(output.layers.find(l => l.part === 'guard')).toMatchObject({ on: false, stops: 0 })
    expect(output.gets).toBe(1)
    expect(output.outcome).toBe('through')
  })

  it('holds below-target and provisional results out of the release gate and board grade', () => {
    const id = 'sec-residency', d = plain(id)
    const { s, p } = of(id)
    const e = evidence(id, d)
    expect(e.evals.results.some(r => r.verdict === 'unproven' && r.score < r.goal.target)).toBe(true)
    expect(e.evals.gate).toBe('held')
    const passes = e.evals.results.filter(r => r.verdict === 'pass').length
    expect(e.evals.failing).toBe(e.evals.results.length - passes)
    expect(e.grades.list.find(g => g.id === 'good')!.score).toBeCloseTo(100 * passes / e.evals.results.length)
    const gate = challengesFor(s, p, d).find(c => c.id === 'gate')!
    expect(gate.check({ design: d, ...e }).done).toBe(false)
    const tuned = plain(id, 'aws', { tuning: 7 })
    const a = assess(s, p, tuned)
    const evals = runEvals(s, p, a, { scale: 2 })
    expect(evals.results.every(r => r.verdict === 'pass')).toBe(true)
    expect(gate.check({ ...e, design: tuned, a, evals }).done).toBe(true)
  })

  it('never awards output protection or a release pass without matching evidence across the catalog', () => {
    for (const s of scenarios) {
      const { p } = of(s.id)
      const a = assess(s, p, plain(s.id))
      const e = runEvals(s, p, a)
      if (e.gate === 'open') expect(e.results.every(r => r.verdict === 'pass'), s.id).toBe(true)
      if (guardCoverage(a).output === 0) {
        const reply = attack(a).find(x => x.id === 'output')
        expect(reply?.layers.some(l => l.part === 'guard' && l.on) ?? false, s.id).toBe(false)
      }
    }
  })

  it.each(['care-imaging', 'ins-health-pricing'])('offers a reachable headroom exercise for %s', id => {
    const { s, p } = of(id), d = plain(id)
    const list = challengesFor(s, p, d)
    expect(list.some(c => c.id === 'break')).toBe(false)
    const task = list.find(c => c.id === 'headroom')!
    const start = evidence(id, d)
    expect(task.check({ design: d, ...start }).done).toBe(false)
    const design = { ...d, load: 100 }
    const a = assess(s, p, design)
    expect(a.over).toHaveLength(0)
    const result = task.check({ ...start, design, a })
    expect(result.done).toBe(true)
    expect(result.says).toContain('capacity left')
  })

  it('keeps the overload exercise when a hard limit can be reached', () => {
    const id = 'soft-saas', { s, p } = of(id), d = plain(id)
    const list = challengesFor(s, p, d)
    expect(list.some(c => c.id === 'headroom')).toBe(false)
    const task = list.find(c => c.id === 'break')!
    const design = { ...d, load: 100 }
    expect(task.check({ design, ...evidence(id, design) }).done).toBe(true)
  })
})
