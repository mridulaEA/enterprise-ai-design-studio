import { describe as suite, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { drawingFrom } from '../src/engine/canvas.ts'
import { describe } from '../src/engine/describe.ts'
import { EXPORTS } from '../src/engine/exports.ts'
import { newDesign } from '../src/engine/model.ts'
import {
  decodeCode,
  defaults,
  definition,
  designFile,
  encodeCode,
  parseDesign,
  snapshot,
  type Replay,
} from '../src/engine/replay.ts'
import { simulate, meets } from '../src/engine/simulate.ts'
import { patterns } from '../src/library/patterns.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { evidence, of, plain } from './helpers.ts'

const make = (id = 'bank-dispute'): Replay => ({
  ...defaults,
  design: plain(id),
  shape: 'spike',
  declared: ['owner'],
  terms: { adoption: 0.8, buildWeeks: 12 },
  seed: 23,
  evalSeed: 6,
  evalScale: 1.5,
  evalRuns: 5,
})
const json = (o: unknown) => parseDesign(JSON.stringify(o))

suite('versioned replay contract', () => {
  it('round trips the entire opening catalog without running imported formulas', () => {
    for (const s of scenarios) {
      const { p } = of(s.id)
      const input = { ...make(s.id), shape: s.opening?.shape ?? 'steady', design: newDesign(s, p) }
      expect(json(designFile(input)).replay, s.id).toEqual(input)
    }
  })
  it.each(['spike', 'steady', 'day', 'bursty', 'ramp'] as const)(
    'preserves settings and results for %s',
    (shape) => {
      const expected = { ...make(), shape },
        file = designFile(expected)
      const { scenario: s, pattern: p, replay } = json(file)
      expect(replay).toEqual(expected)
      expect(decodeCode(encodeCode(expected)).replay).toEqual(expected)
      const a = simulate(s, p, expected.design, expected),
        b = simulate(s, p, replay.design, replay)
      expect([b.okRate, b.requests, b.p95, meets(b, s)]).toEqual([a.okRate, a.requests, a.p95, meets(a, s)])
    },
  )
  it('the export action persists the requested sample size, independently of stochastic completions', () => {
    const replay = { ...make(), requests: 6000 }
    const pack = {
      ...evidence('bank-dispute', replay.design, new Set(replay.declared), replay),
      declared: new Set(replay.declared),
      replay,
    }
    const file = EXPORTS.find((e) => e.id === 'design')!.files(pack)[0]!
    expect(parseDesign(file.text).replay).toEqual(replay)
    expect(snapshot({ ...replay })).toEqual(replay)
  })
  it('imports a custom scenario, drawing or code-derived system using trusted component definitions', () => {
    for (const p of patterns) {
      const drawing = drawingFrom(p, p.defaults.steps ?? 1)
      for (const hand of [false, true]) {
        const scenario = {
          ...describe('Review invoices with SAP.').scenario,
          id: 'mine-01',
          pattern: hand ? 'mine' : p.id,
          load: { steps: drawing.steps },
        }
        const def = definition({ scenario, ...(hand ? { drawing } : {}) })
        const input = { ...make(), design: newDesign(def.scenario, def.pattern) }
        const out = json(designFile(input, def))
        expect(out.scenario).toEqual(scenario)
        expect(out.pattern).toEqual(def.pattern)
        expect(out.drawing).toEqual(hand ? drawing : undefined)
        expect(out.replay).toEqual(input)
        expect(() => encodeCode(input)).toThrow()
      }
    }
  })
  it('rejects malformed component IDs, invalid control values, unknown versions, cycles and unsupported model selections', () => {
    const base = designFile(make())
    for (const invalid of [
      { ...base, engine: 'unknown' },
      { ...base, version: 3 },
      { ...base, seed: -1 },
      { ...base, shape: 'bad' },
      { ...base, requests: 0 },
      { ...base, evalScale: 99 },
      { ...base, terms: { adoption: 2 } },
      { ...base, declared: ['fake-control'] },
      ...[
        { faults: [{ part: 'bad', kind: 'slow', from: 0, to: 1 }] },
        { products: { llm: 'not-a-model' } },
        { removed: ['toString'] },
        { load: null },
        { knobs: { ...base.design.knobs, retries: 5000 } },
        { target: 'unknown' },
      ].map((d) => ({ ...base, design: { ...base.design, ...d } })),
    ])
      expect(() => json(invalid)).toThrow()
    const drawing = drawingFrom(patterns[0]!)
    const edge = drawing.edges.find((e) => e.from !== drawing.nodes.find((n) => n.kind === 'channel')!.id)!
    drawing.edges.push({ ...edge, from: edge.to, to: edge.from })
    expect(() =>
      definition({
        scenario: { ...describe('').scenario, id: 'mine-test', pattern: 'mine', load: { steps: 1 } },
        drawing,
      }),
    ).toThrow()
    expect(() => decodeCode('ff--')).toThrow()
  })
  it('opens a version 2 file from before the newest settings existed, with the usual ones', () => {
    const file = designFile(make())
    const { reserve, spill, links, checkFirst, ...knobs } = file.design.knobs
    const opened = json({ ...file, design: { ...file.design, knobs } })
    expect(opened.warning).toBe('')
    expect(opened.replay.design.knobs).toMatchObject({ reserve, spill, links, checkFirst })
    expect(() => json({ ...file, design: { ...file.design, knobs: { ...file.design.knobs, reserve: 9 } } })).toThrow()
    const { retries: _, ...without } = file.design.knobs
    expect(() => json({ ...file, design: { ...file.design, knobs: without } })).toThrow()
  })
  it('sends the requirements of a brief along with the design made from it', () => {
    const asks = [{ id: 'R1', text: 'It must answer within 8 seconds.', page: 1, topic: 'speed' as const, must: true }]
    const scenario = { ...describe('Answer staff questions.').scenario, id: 'mine-02', pattern: 'rag' }
    const def = definition({ scenario, from: 'brief.pdf', asks })
    const opened = json(designFile({ ...make(), design: newDesign(def.scenario, def.pattern) }, def))
    expect(opened).toMatchObject({ from: 'brief.pdf', asks })
  })
  it('marks legacy settings as approximations and keeps old link traffic', () => {
    const { design } = make()
    const v1 = json({ format: 'rush-hour-design', version: 1, design, declared: [] })
    expect(v1.warning).toContain('Older design')
    expect(v1.replay).toMatchObject({ shape: 'steady', requests: 900, seed: 7 })
    expect(
      decodeCode(Buffer.from(JSON.stringify({ s: design.scenario, t: 'aws', h: 'spike' })).toString('hex'))
        .replay.shape,
    ).toBe('spike')
  })
  it('replays the exported spike in the CLI with the saved seed and sample size', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rush-hour-'))
    try {
      const path = join(dir, 'saved.json'),
        r = { ...make('bank-fraud'), seed: 7 }
      const { s, p } = of(r.design.scenario),
        run = simulate(s, p, r.design, r)
      const cli = () =>
        spawnSync(process.execPath, ['scripts/simulate.ts', '--design', path, '--json'], {
          encoding: 'utf8',
        })
      writeFileSync(path, JSON.stringify(designFile(r)))
      const result = cli()
      expect(result.status, result.stderr).toBe(meets(run, s) ? 0 : 1)
      expect(JSON.parse(result.stdout)).toMatchObject({
        shape: r.shape,
        seed: r.seed,
        requests: r.requests,
        worked: run.okRate,
        p95: run.p95,
        completed: run.requests,
      })
      writeFileSync(path, JSON.stringify({ ...designFile(r), seed: -1 }))
      expect(cli().status).toBe(2)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
