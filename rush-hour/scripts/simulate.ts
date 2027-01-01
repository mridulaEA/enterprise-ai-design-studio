/**
 * Runs a scenario from the command line, so a design can be checked in a pipeline.
 *   npm run simulate -- bank-dispute
 *   npm run simulate -- rel-launch --on azure --load 3 --shape spike --down llm
 *   npm run simulate -- --design my-design.json      a design file saved from the lab
 *   npm run simulate -- --all --part 1/4             every scenario on all five platforms, in four shares
 *   npm run simulate -- --list
 * It ends with code 1 when a goal is missed.
 */
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { assess, defaultKnobs, fmt, near, newDesign, secs, usd } from '../src/engine/model.ts'
import { meets, simulate } from '../src/engine/simulate.ts'
import type { Area, Cloud, Design, Shape, Target } from '../src/engine/types.ts'
import { patternById } from '../src/library/patterns.ts'
import { scenarioById, scenarios } from '../src/library/scenarios.ts'

const ON: Target[] = ['aws', 'azure', 'gcp', 'hybrid', 'neutral'], SHAPES: Shape[] = ['steady', 'day', 'ramp', 'spike', 'bursty']
const { values: o, positionals } = parseArgs({ allowPositionals: true, options: { on: { type: 'string', default: 'aws' }, in: { type: 'string', default: 'us' }, load: { type: 'string', default: '1' }, shape: { type: 'string', default: 'steady' }, seed: { type: 'string', default: '7' }, requests: { type: 'string', default: '2000' }, down: { type: 'string' }, slow: { type: 'string' }, design: { type: 'string' }, all: { type: 'boolean' }, part: { type: 'string', default: '1/1' }, list: { type: 'boolean' }, json: { type: 'boolean' } } })
const stop = (text: string): never => { console.error(text); process.exit(2) }
const one = <T extends string>(name: string, value: string, of: readonly T[]): T => of.find((x) => x === value) ?? stop(`--${name} must be one of: ${of.join(', ')}`)
const number = (name: string, value: string, low: number, high: number) => { const n = Number(value); return Number.isFinite(n) && n >= low && n <= high ? n : stop(`--${name} must be a number from ${low} to ${high}`) }

if (o.list) { for (const s of scenarios) console.log(`${s.id.padEnd(24)} ${s.sector.padEnd(28)} ${s.title}`); process.exit(0) }
if (o.all) {
  const [n, of] = o.part!.split('/').map(Number) as [number, number]
  if (!(n >= 1 && of >= 1 && n <= of)) stop('--part must look like 1/4')
  const mine = scenarios.filter((_, i) => i % of === n - 1); let missed = 0
  for (const s of mine) { const p = patternById.get(s.pattern)!; for (const t of ON) { const r = simulate(s, p, newDesign(s, p, t, 'us', 'aws', true), { requests: 1000 }); if (!meets(r, s)) { missed++; console.log(`${s.id} on ${t}: ${(r.okRate * 100).toFixed(2)}% worked (goal ${s.slo.ok}%), 95 in 100 within ${near(r.p95, s.slo.p95)} (goal ${secs(s.slo.p95)})`) } } }
  console.log(`${mine.length * ON.length} designs run, ${missed} missed their goal`); process.exit(missed ? 1 : 0)
}
let design: Design | undefined
if (o.design) { const f = JSON.parse(readFileSync(o.design, 'utf8')) as { format?: string; design?: Design }; if (f.format !== 'rush-hour-design' || !f.design) stop('That is not a design file from the lab'); design = f.design! }
const id = design?.scenario ?? positionals[0] ?? stop('Name a scenario. “--list” shows them all.'), s = scenarioById.get(id) ?? stop(`No scenario is called “${id}”. “--list” shows them all.`), p = patternById.get(s.pattern)!
if (!design) { const d = newDesign(s, p, one('on', o.on!, ON), one('in', o.in!, ['us', 'eu'] as Area[]), 'aws' as Cloud, true); design = { ...d, load: number('load', o.load!, 0.01, 1000) } } else design = { ...design, knobs: { ...defaultKnobs(s, p), ...design.knobs } }
for (const [kind, part] of [['down', o.down], ['slow', o.slow]] as const) if (part) { if (!(part in p.parts)) stop(`This system has no part called “${part}”. It has: ${Object.keys(p.parts).join(', ')}`); design.faults = [...design.faults, { part, kind, from: 0.35, to: 0.55, ...(kind === 'slow' ? { by: 8 } : {}) }] }
const a = assess(s, p, design), r = simulate(s, p, design, { requests: number('requests', o.requests!, 50, 100_000), seed: number('seed', o.seed!, 0, 1e9), shape: one('shape', o.shape!, SHAPES) }), ok = meets(r, s)
if (o.json) console.log(JSON.stringify({ scenario: s.id, design, goal: s.slo, met: ok, worked: r.okRate, p50: r.p50, p95: r.p95, p99: r.p99, twice: r.duplicates, costAMonth: a.tech, breaksAt: a.breaksAt, runsOutFirst: a.firstToBreak }, null, 2))
else {
  console.log(`${s.title}, on ${design.target} at ${fmt(design.load)} times today’s load`)
  for (const line of r.story) console.log(`  ${line}`)
  console.log(`  It costs ${usd(a.tech)} a month.${a.firstToBreak ? ` ${a.parts.get(a.firstToBreak)!.name} runs out first, at ${fmt(a.breaksAt)} times today’s load.` : ''}`)
  console.log(ok ? 'It holds.' : 'It does not hold.')
}
process.exit(ok ? 0 : 1)
