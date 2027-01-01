/**
 * Checks the library and the price data without running a single request. It takes about a second.
 *   npm run validate
 */
import { readFileSync } from 'node:fs'
import { products } from '../src/catalog/products.ts'
import { assess, newDesign } from '../src/engine/model.ts'
import type { Call, Target } from '../src/engine/types.ts'
import { concepts, tradeOffs } from '../src/library/cards.ts'
import { drills } from '../src/library/drills.ts'
import { evalPlan } from '../src/library/evalplan.ts'
import { patternById, patterns } from '../src/library/patterns.ts'
import { disciplines, scenarios, sectors } from '../src/library/scenarios.ts'

const wrong: string[] = [], notes: string[] = []
const must = (ok: boolean, text: string) => { if (!ok) wrong.push(text) }
const walk = (calls: Call[]): Call[] => calls.flatMap((c) => [c, ...walk(c.inside ?? [])])
const targets: Target[] = ['aws', 'azure', 'gcp', 'hybrid', 'neutral'], ids = new Set<string>()

for (const p of patterns) {
  for (const c of walk(p.plan)) must(c.to === '~' || c.to in p.parts, `Pattern ${p.id} calls “${c.to}”, which is not one of its parts`)
  for (const step of p.story) for (const id of step.show) must(id.startsWith('{') || id in p.parts, `Pattern ${p.id}, story step “${step.title}”, shows “${id}”, which is not one of its parts`)
}
for (const s of scenarios) {
  must(!ids.has(s.id), `Two scenarios share the id ${s.id}`); ids.add(s.id)
  must(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(s.id), `${s.id} is not safe in an address`)
  const p = patternById.get(s.pattern)
  if (!p) { wrong.push(`${s.id} uses a pattern that does not exist: ${s.pattern}`); continue }
  must(s.slo.ok > 90 && s.slo.ok <= 100 && s.slo.p95 > 0, `${s.id} has a goal that makes no sense`)
  must(new Set(evalPlan(s).map((g) => g.what)).size === evalPlan(s).length, `${s.id} asks the same test twice`)
  for (const t of targets) try { const a = assess(s, p, newDesign(s, p, t, 'us', 'aws', true)); must(Number.isFinite(a.total) && a.tech > 0, `${s.id} on ${t} has no sensible price`) } catch (e) { wrong.push(`${s.id} on ${t}: ${(e as Error).message}`) }
}
for (const p of products) for (const l of p.price) must(l.price.basis !== 'vendor' || !!l.price.source, `${p.id}: “${l.what}” says it is a vendor price, but names no source`)
for (const d of drills) { must(ids.has(d.scenario), `Drill ${d.id} uses a scenario that does not exist`); must(d.causes.filter((c) => c.right).length === 1, `Drill ${d.id} needs exactly one right cause`) }
for (const c of concepts) must(!c.scenario || ids.has(c.scenario), `Idea ${c.id} points at a scenario that does not exist`)
for (const t of tradeOffs) must(ids.has(t.scenario), `Trade-off ${t.id} points at a scenario that does not exist`)

const now = Date.now()
for (const f of ['aws', 'azure', 'gcp', 'models']) {
  const read = (JSON.parse(readFileSync(new URL(`../data/prices/${f}.json`, import.meta.url), 'utf8')) as { readOn: string }).readOn, days = Math.floor((now - Date.parse(read)) / 86_400_000)
  if (days > 90) notes.push(`The ${f} prices are ${days} days old. Run “npm run prices:refresh”.`)
}
const vendor = products.flatMap((p) => p.price).filter((l) => l.price.basis === 'vendor').length, guessed = products.flatMap((p) => p.price).filter((l) => l.price.basis !== 'vendor').length
console.log(`${scenarios.length} scenarios in ${sectors.length} industries and ${disciplines.length} skills, ${patterns.length} patterns, ${products.length} products, ${drills.length} drills, ${concepts.length} ideas`)
console.log(`${vendor} prices from vendor lists, ${guessed} assumed and marked as such`)
for (const n of notes) console.log(`Note: ${n}`)
for (const w of wrong) console.error(`Wrong: ${w}`)
console.log(wrong.length ? `${wrong.length} to fix` : 'All good')
process.exit(wrong.length ? 1 : 0)
