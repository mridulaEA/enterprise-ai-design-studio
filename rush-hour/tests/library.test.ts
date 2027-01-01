import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { products } from '../src/catalog/products.ts'
import { assess, newDesign } from '../src/engine/model.ts'
import type { Call } from '../src/engine/types.ts'
import { concepts, tradeOffs } from '../src/library/cards.ts'
import { drills } from '../src/library/drills.ts'
import { evalPlan } from '../src/library/evalplan.ts'
import { KNOWS, plan, WANTS, WHO } from '../src/library/paths.ts'
import { patternById, patterns } from '../src/library/patterns.ts'
import { disciplines, scenarioById, scenarios, sectors } from '../src/library/scenarios.ts'
import { TARGETS } from './helpers.ts'

const walk = (calls: Call[]): Call[] => calls.flatMap((c) => [c, ...walk(c.inside ?? [])])
describe('the library', () => {
  it('has the size the pages say it has', () => { expect(scenarios).toHaveLength(163); expect(sectors).toHaveLength(24); expect(disciplines).toHaveLength(4); expect(patterns).toHaveLength(17) })
  it('gives every scenario its own id, title and worst case', () => { for (const f of ['id', 'title', 'worst'] as const) expect(new Set(scenarios.map((s) => s[f])).size, f).toBe(scenarios.length) })
  it('uses ids that are safe in an address', () => { for (const s of scenarios) expect(s.id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/) })
  it('fills in every scenario', () => {
    for (const s of scenarios) {
      expect(patternById.has(s.pattern), s.id).toBe(true)
      expect(s.slo.ok, s.id).toBeGreaterThan(90); expect(s.slo.ok, s.id).toBeLessThanOrEqual(100); expect(s.slo.p95, s.id).toBeGreaterThan(0)
      expect(s.load.perDay, s.id).toBeGreaterThan(0); expect(s.value.each, s.id).toBeGreaterThan(0); expect(s.value.share, s.id).toBeLessThanOrEqual(1)
      expect(s.evals.length, s.id).toBeGreaterThan(0); expect(s.rules.length, s.id).toBeGreaterThan(0); expect(s.data.length, s.id).toBeGreaterThan(0)
    }
  })
  it('never asks the same test twice, and keeps scores inside a hundred', () => { for (const s of scenarios) { const list = evalPlan(s); expect(new Set(list.map((g) => g.what)).size, s.id).toBe(list.length); for (const g of list) { expect(g.now, `${s.id}: ${g.what}`).toBeLessThanOrEqual(100); expect(g.target, `${s.id}: ${g.what}`).toBeLessThanOrEqual(100); expect(g.cases).toBeGreaterThan(0) } } })
})
describe('patterns', () => {
  it.each(patterns.map((p) => [p.id, p] as const))('%s only calls parts it has, and its story only shows parts it has', (_, p) => {
    for (const c of walk(p.plan)) if (c.to !== '~') expect(p.parts, c.to).toHaveProperty(c.to) // “~” only groups the calls inside it
    for (const step of p.story) for (const id of [...step.show, ...(step.focus ?? []), ...(step.hurt ?? [])]) if (!id.startsWith('{')) expect(p.parts, `${step.title}: ${id}`).toHaveProperty(id)
    expect(p.story[0]!.kind).toBe('start'); expect(p.story.at(-1)!.kind).toBe('end')
  })
  it('explains what each part is for, and what goes wrong without it', () => { for (const p of patterns) for (const [id, part] of Object.entries(p.parts)) { expect(part.why.length, `${p.id}.${id}`).toBeGreaterThan(10); expect(part.without.length, `${p.id}.${id}`).toBeGreaterThan(10) } })
  it('can be built on all five platforms, in both regions, with a real price for every part', () => {
    for (const p of patterns) { const s = scenarios.find((x) => x.pattern === p.id)!; for (const t of TARGETS) for (const area of ['us', 'eu'] as const) { const a = assess(s, p, newDesign(s, p, t, area, 'aws', true)); expect(a.parts.size).toBe(Object.keys(p.parts).length); expect(Number.isFinite(a.total), `${p.id} ${t} ${area}`).toBe(true); expect(a.tech, `${p.id} ${t} ${area}`).toBeGreaterThan(0); for (const part of a.parts.values()) expect(part.product.targets.includes(t) || t === 'hybrid', `${part.product.id} on ${t}`).toBe(true) } }
  })
})
describe('products', () => {
  it('have their own ids', () => expect(new Set(products.map((p) => p.id)).size).toBe(products.length))
  it('name a source for every price and limit said to come from a vendor', () => {
    for (const p of products) { for (const l of p.price) if (l.price.basis === 'vendor') expect(l.price.source, `${p.id}: ${l.what}`).toMatch(/^https:\/\//); for (const c of p.caps ?? []) if (c.basis === 'vendor') expect(c.source, `${p.id}: ${c.what}`).toMatch(/^https:\/\//) }
  })
})
describe('learning material', () => {
  it('points only at things that exist', () => { for (const c of concepts) if (c.scenario) expect(scenarioById.has(c.scenario), c.id).toBe(true); for (const t of tradeOffs) expect(scenarioById.has(t.scenario), t.id).toBe(true) })
  it('hides exactly one cause in each drill', () => { for (const d of drills) { expect(d.causes.filter((c) => c.right), d.id).toHaveLength(1); expect(scenarioById.has(d.scenario), d.id).toBe(true); expect(d.fixes.length).toBeGreaterThan(2) } })
  it('plans a route for everyone', () => { for (const w of WHO) for (const k of KNOWS) for (const g of WANTS) { const steps = plan(w.id, k.id, g.id); expect(steps.length).toBeGreaterThan(2); for (const s of steps) { if (s.kind === 'lab' || s.kind === 'story' || s.kind === 'scenario') expect(scenarioById.has(s.id), s.id).toBe(true); if (s.kind === 'drill') expect(drills.some((d) => d.id === s.id), s.id).toBe(true) } } })
})
describe('house rules', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|css|json|html)$/.test(f) ? [p] : [] })
  const text = files('src').concat('index.html').map((f) => [f, readFileSync(f, 'utf8')] as const)
  it('holds no keys, tokens or passwords', () => { for (const [f, t] of text) expect(t, f).not.toMatch(/AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY/) })
  it('leaves no unfinished notes behind', () => { for (const [f, t] of text) expect(t, f).not.toMatch(/\b(TODO|FIXME|XXX|lorem ipsum)\b/) })
})
