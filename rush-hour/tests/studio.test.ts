import { beforeAll, describe as group, expect, it } from 'vitest'
import { drawingFrom, patternFrom, problems } from '../src/engine/canvas.ts'
import { readCode } from '../src/engine/codeimport.ts'
import { describe } from '../src/engine/describe.ts'
import { assess, newDesign } from '../src/engine/model.ts'
import { meets, simulate } from '../src/engine/simulate.ts'
import { kindWords } from '../src/library/kinds.ts'
import { patternById, patterns } from '../src/library/patterns.ts'
import { scenarioById, scenarios } from '../src/library/scenarios.ts'

group('describe it', () => {
  it('finds the numbers, the place and the platform, and says where it saw them', () => {
    const r = describe('A phone assistant for our insurance customers in Germany. About 12,000 calls a day. It must answer within 2 seconds. We run on Azure.')
    expect(r.patterns[0]!.id).toBe('voice'); expect(r.target).toBe('azure'); expect(r.area).toBe('eu'); expect(r.scenario.load.perDay).toBe(12000); expect(r.scenario.slo.p95).toBe(2); expect(r.scenario.sector).toBe('Insurance')
    for (const f of r.found) expect(f.from.length).toBeGreaterThan(0)
  })
  it.each([['Read supplier invoices as PDF and post them to SAP, 4,000 a day', 'docs'], ['Answer staff questions from our policy handbook', 'rag'], ['Spot fraud in card payments before they leave', 'score'], ['Forecast demand for every store overnight', 'batch'], ['Watch sensor telemetry from our machines for anomalies', 'stream']])('reads “%s” as %s', (text, id) => expect(describe(text).patterns[0]!.id).toBe(id))
  it('survives nonsense', () => { for (const t of ['', '???', 'a'.repeat(50000), '9999999999999 calls a day', '<script>alert(1)</script>']) { const r = describe(t), p = patternById.get(r.patterns[0]?.id ?? 'rag')!; expect(Number.isFinite(assess(r.scenario, p, newDesign(r.scenario, p)).tech)).toBe(true) } })
})
group('read my code', () => {
  it('finds the parts, and what is dangerous', () => {
    const r = readCode('from openai import OpenAI\nimport chromadb\nclient = OpenAI(api_key="sk-abcdefghijklmnopqrstuvwxyz123456")\nwhile True:\n    r = client.chat.completions.create(model="x-latest", messages=m, tools=T)\n')
    expect(r.language).toBe('Python'); expect(r.pieces.map((p) => p.kind)).toEqual(expect.arrayContaining(['model', 'vector'])); expect(r.smells.some((s) => s.severity === 'high')).toBe(true); expect(r.missing.length).toBeGreaterThan(3)
  })
  it('never repeats a key it has found', () => expect(JSON.stringify(readCode('key = "sk-abcdefghijklmnopqrstuvwxyz123456"\nfrom openai import OpenAI'))).not.toContain('abcdefghijklmnop'))
  it('opens a notebook, and says so when it cannot', () => { expect(readCode(JSON.stringify({ cells: [{ cell_type: 'code', source: ['import anthropic\n'] }, { cell_type: 'markdown', source: 'hello' }] })).cells).toBe(1); expect(readCode('{"cells": [oops').error).toBeTruthy() })
})
group('draw it', () => {
  it('turns every pattern into a drawing and back into a system that runs', () => {
    for (const p of patterns) { const s = scenarios.find((x) => x.pattern === p.id)!, d = drawingFrom(p, s.load.steps ?? p.defaults.steps ?? 1); expect(problems(d).filter((x) => /nothing|no way|cannot/i.test(x.text) && !x.node), p.id).toHaveLength(0); const q = patternFrom(d, kindWords), own = { ...s, pattern: q.id, names: {} }, a = assess(own, q, newDesign(own, q, 'aws', 'us', 'aws', true)); expect(a.parts.size, p.id).toBe(d.nodes.length); expect(simulate(own, q, newDesign(own, q, 'aws', 'us', 'aws', true), { requests: 150 }).okRate, p.id).toBeGreaterThan(0.8) }
  })
  it('says what is missing from a drawing', () => expect(problems({ nodes: [], edges: [], steps: 1 }).length).toBeGreaterThan(0))
})
group('sharing a design', () => {
  let store: typeof import('../src/app/store.ts')
  beforeAll(async () => { const kept = new Map<string, string>(); Object.assign(globalThis, { addEventListener: () => undefined, localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) } }); store = await import('../src/app/store.ts') })
  it('comes back exactly as it was sent', () => {
    const was = () => store.slotOf('bank-dispute').design
    store.setDesign('bank-dispute', (d) => ({ ...d, target: 'hybrid', base: 'gcp', area: 'eu', load: 4.2, removed: ['guard'], products: {}, faults: [{ part: 'llm', kind: 'slow', from: 0.2, to: 0.6, by: 8 }], knobs: { ...d.knobs, idempotent: true, trim: 0.25, standby: ['vector'], tier: 'medium' } }))
    const sent = structuredClone(was()), code = store.designCode('bank-dispute'); expect(code).toMatch(/^[0-9a-f]+$/)
    store.startAgain('bank-dispute'); expect(was()).not.toEqual(sent); expect(store.openCode(code)).toBe('bank-dispute'); expect(was()).toEqual(sent)
  })
  it('checks everything in a code it is given', () => {
    const hex = (x: unknown) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('hex')
    for (const bad of ['', 'zz', '7b', hex('not json'), hex({ s: 'nobody' }), hex({ s: '__proto__' })]) expect(store.openCode(bad)).toBeNull()
    expect(store.openCode(hex({ s: 'bank-dispute', t: 'mars', l: 1e9, k: { retries: -5, tier: 'huge', standby: ['nowhere'], unknown: 1, idempotent: 'yes' }, r: ['nowhere', 7], f: [{ part: 'nowhere', kind: 'down' }, { part: 'llm', kind: 'explode' }] }))).toBe('bank-dispute')
    const d = store.slotOf('bank-dispute').design; expect(d.target).toBe('aws'); expect(d.load).toBe(100); expect(d.knobs.retries).toBe(0); expect(d.knobs.tier).toBe('small'); expect(d.knobs.standby).toEqual([]); expect('unknown' in d.knobs).toBe(false); expect(d.removed).toEqual([]); expect(d.faults).toEqual([])
    const s = scenarioById.get('bank-dispute')!, p = patternById.get(s.pattern)!; expect(typeof meets(simulate(s, p, { ...d, load: 1 }, { requests: 100 }), s)).toBe('boolean')
  })
  it('undoes one change at a time', () => { store.startAgain('corp-hr'); const first = store.slotOf('corp-hr').design.load; store.setDesign('corp-hr', (d) => ({ ...d, load: 2 })); store.setDesign('corp-hr', (d) => ({ ...d, load: 3 })); store.undo('corp-hr'); expect(store.slotOf('corp-hr').design.load).toBe(2); store.undo('corp-hr'); expect(store.slotOf('corp-hr').design.load).toBe(first) })
})
