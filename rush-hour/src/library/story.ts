import { businessCase, terms } from '../engine/finance.ts'
import { riskTier } from '../engine/governance.ts'
import { assess, fmt, newDesign, pct, secs, usd, type Assessment, type Use } from '../engine/model.ts'
import type { Area, Cloud, DataClass, Pattern, Scenario, StoryStep, Target } from '../engine/types.ts'
import { evalPlan } from './evalplan.ts'

/**
 * The walkthrough of one scenario. The pattern gives the order in which things go wrong. The scenario gives everything
 * else: who it is for, what the worst case is, which rules apply, the sum behind the first limit, the tests and the money.
 */
const DATA: Record<DataClass, string> = { public: 'public', internal: 'internal', personal: 'personal', health: 'health', payment: 'payment', secret: 'confidential', children: 'children’s', biometric: 'biometric' }
const PLACE: Record<Target, string> = { aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud', hybrid: 'a hybrid setup', neutral: 'a cloud-neutral stack' }
/** A system's name as it reads inside a sentence: “the card system”, “billing”, “the ERP”. */
export const named = (x: string) => { const w = /^[A-Z]{2}/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1); return /(s|data|ing|history|ation|ment)$/i.test(x) ? w : `the ${w}` }
const list = (x: string[]) => (x.length < 2 ? x[0] ?? '' : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`)
const low = (x: string) => x.toLowerCase().replace(/^ai /, 'AI ').replace(/\bai\b/g, 'AI').replace(/^mcp/, 'MCP')
const upper = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

/** What to do about the limit that runs out first. It depends on whose limit it is. */
function room(a: Assessment, u: Use): { title: string; body: string } {
  const p = a.parts.get(u.part)!, next = u.raise?.[0], name = low(p.name)
  if (p.kind === 'external') return { title: 'Ask it less often', body: `${upper(named(p.name))} was never built for so many questions. Keep a copy of what you read most, let changes wait in line, and stop calling while it struggles.` }
  if (u.kind === 'tokens') return { title: 'Ask for less, then ask for more', body: `Shorter prompts and a cache make room today.${next ? ` Ask ${p.product.vendor} for ${fmt(next)} tokens a minute as well. They can take two weeks to say yes, so ask before you need it.` : ''}` }
  if (u.kind === 'servers') return { title: p.kind === 'model' ? 'More servers, or fewer questions' : 'Let it grow sooner', body: `${next ? `Allow up to ${fmt(next)} instead of ${fmt(u.limit)}. ` : ''}${p.product.scale!.delayS > 60 ? `A new one takes about ${secs(p.product.scale!.delayS)} to start, so keep a few ready before the rush.` : 'New ones start within a minute, but only if the limit lets them.'}` }
  return next ? { title: 'Ask before you need it', body: `${p.product.name} can go from ${fmt(u.limit)} to ${fmt(next)} ${u.unit} if you ask. It takes a few days, so do it in a quiet week.` } : { title: 'This one cannot be raised', body: `${p.product.name} stops at ${fmt(u.limit)} ${u.unit}. So send ${name} less to do, or choose another product for it.` }
}

export function storyFor(s: Scenario, p: Pattern, target: Target, area: Area, base: Cloud): { steps: StoryStep[]; a: Assessment } {
  const design = newDesign(s, p, target, area, base, true), a = assess(s, p, design), w = a.work
  const first = a.firstToBreak ? a.parts.get(a.firstToBreak) : undefined, use = first ? a.uses.filter((u) => u.part === first.id && !u.soft).sort((x, y) => x.breaksAt - y.breaksAt)[0] : undefined
  const words: Record<string, string> = { who: s.who, system: s.systems[0] ? named(s.systems[0]) : 'your systems', worst: s.worst, perDay: fmt(w.perDay), cost: usd(a.tech), break: fmt(a.breaksAt), target: secs(s.slo.p95), firstPart: first ? low(first.name) : 'one part', firstId: first?.id ?? '' }
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '').replace(/(^|[.!?] )([a-z])/g, (_, x: string, y: string) => x + y.toUpperCase())
  const ids = (l?: string[]) => [...new Set((l ?? []).map((x) => (x === '{firstId}' ? words.firstId! : x)).filter((x) => x in p.parts))]
  const kinds = (show: string[], ...k: string[]) => show.filter((id) => k.includes(p.parts[id]!.kind))
  const base_: StoryStep[] = p.story.length ? p.story : ownSteps(p)
  const steps: StoryStep[] = base_.map((x) => ({ ...x, title: fill(x.title), body: fill(x.body), show: ids(x.show), focus: ids(x.focus), ...(x.hurt ? { hurt: ids(x.hurt) } : {}) }))
  const know = (at: number, title: string, body: string, focus: (show: string[]) => string[], kind: StoryStep['kind'] = 'know') => { const show = steps[at]!.show, f = focus(show); steps.splice(at + 1, 0, { kind, title, body, show, focus: f, ...(kind === 'break' ? { hurt: f } : {}) }) }
  /** The first step that shows a part of one of these kinds. */
  const when = (...k: string[]) => steps.findIndex((x) => kinds(x.show, ...k).length > 0 && x.kind === 'fix')

  // The job, in numbers.
  const people = s.audience === 'machines' || !(s.load.users ?? p.defaults.users) ? '' : ` ${fmt(w.users)} people are behind it.`
  know(0, 'How big is the job?', `About ${fmt(w.perDay)} times a day, mostly in ${fmt(w.hours)} hours.${people} At the busiest moment that is ${a.peakRps >= 1 ? `${fmt(a.peakRps)} a second` : a.peakRps * 60 >= 1 ? `${fmt(a.peakRps * 60)} a minute` : `${fmt(a.peakRps * 3600)} an hour`}. ${s.slo.ok} in 100 must work, and 95 in 100 must finish within ${secs(s.slo.p95)}.`, (show) => kinds(show, 'channel'))

  // Whose data it is, and which rules follow.
  const private_ = s.data.filter((d) => d !== 'public' && d !== 'internal'), tier = riskTier(s, p)
  if (private_.length || s.rules.length) {
    const spot = when('identity', 'guard', 'policy', 'vector', 'secrets'), high = tier.risk === 'high' ? ' The EU AI Act would count this as high risk, so the records, the tests and the person in charge are duties, not choices.' : tier.risk === 'check' ? ' It sits close to an area the EU AI Act calls high risk. Write down why it is not.' : ''
    know(spot < 0 ? 0 : spot, private_.length ? 'Whose data is this?' : 'Which rules apply?', `${private_.length ? `It handles ${list(private_.map((d) => DATA[d]))} data. ` : ''}${s.rules.length ? `The rules to check are ${list(s.rules)}. ` : ''}${private_.length ? 'They decide where the model may run, what is kept and for how long.' : 'Someone will ask how you meet them, so keep the records from the first day.'}${high}`, (show) => kinds(show, 'identity', 'guard', 'policy', 'secrets', 'vector', 'files').slice(0, 3))
  }

  // What the people in the loop really have to do.
  const desk = [...a.parts.values()].find((x) => x.kind === 'approval'), at = desk ? steps.findIndex((x) => x.show.includes(desk.id) && x.kind === 'fix') : -1
  if (desk && at >= 0 && a.desk) {
    const share = design.knobs.reviewShare, each = w.perDay * share, every = share >= 0.995
    know(at, 'How much can people really read?', `${every ? 'Every one goes' : share >= 0.01 ? `${pct(share)} of them go` : `About 1 in ${fmt(Math.round(1 / share))} goes`} to a person. That is ${each >= 1 ? `${fmt(each)} a day` : `about one every ${fmt(Math.round(1 / each))} days`}, at ${fmt(w.reviewMin)} ${w.reviewMin === 1 ? 'minute' : 'minutes'} each, so ${a.reviewers} ${a.reviewers === 1 ? 'person' : 'people'} on duty. ${a.desk.breaksAt < 1.6 ? 'They are nearly full already. Past that, people stop reading and start clicking yes.' : 'If far more arrive than they can read, people stop reading and start clicking yes.'}`, () => [desk.id])
  }

  // The first limit, with the sum behind it.
  const told = steps.some((x) => x.kind === 'break' && x.body.includes(`At ${words.break} times`))
  if (first && use && a.breaksAt > 25 && !told) {
    const near = desk && a.desk && a.desk.breaksAt < a.breaksAt ? `The people who review are much closer: they are full at ${fmt(a.desk.breaksAt)} times.` : 'Spend your time on quality and cost instead.'
    know(steps.length - 2, 'Room to grow', `The first thing to run out is ${low(first.name)}, at ${words.break} times today’s load. That is a long way off. ${near}`, () => [near.startsWith('The people') ? desk!.id : first.id])
  } else if (first && use && Number.isFinite(a.breaksAt)) {
    const sum = `${first.kind === 'external' ? `${upper(named(first.name))} was there long before the AI.` : `On ${PLACE[target]}, ${low(first.name)} runs on ${first.product.name}.`} ${upper(use.what.replace(/, shared with other parts/, ''))}: ${fmt(use.used)} of ${fmt(use.limit)}${use.unit && !use.what.toLowerCase().includes(use.unit) ? ` ${use.unit}` : ''} at today’s busiest moment. ${upper(use.how)}.`
    let spot = steps.findIndex((x) => x.kind === 'break' && x.hurt?.includes(first.id) && x.body.includes(`At ${words.break} times`))
    if (spot < 0) {
      const last = steps.length - 1, full = steps.map((x, i) => ({ x, i })).filter(({ x }) => x.show.includes(first.id) && x.kind === 'fix').pop()
      const before = Math.min(last - 1, full?.i ?? last - 1)
      know(before, 'Then it gets busy', `At ${words.break} times today’s load, ${low(first.name)} is full, and everyone behind it waits.`, () => [first.id], 'break'); spot = before + 1
    }
    const more = room(a, use)
    know(spot, 'The sum behind it', sum, () => [first.id])
    if (steps[spot + 2]?.kind !== 'fix' || !steps[spot + 2]!.focus?.includes(first.id)) know(spot + 1, more.title, more.body, () => [first.id], 'fix')
  }

  // What it has to prove, and what it gives back.
  const tests = evalPlan(s).filter((g) => s.evals.some((e) => e.what === g.what)).slice(0, 3), worst = [...tests].sort((x, y) => (y.target - y.now) - (x.target - x.now))[0]
  if (tests.length) know(steps.length - 2, 'What it has to prove', `Before anyone relies on it: ${tests.map((g) => `${g.what.charAt(0).toLowerCase()}${g.what.slice(1)}, ${g.target}%`).join('; ')}.${worst && worst.now < worst.target ? ` The hardest of these starts at ${worst.now}%, so about ${fmt(Math.max(1, Math.round((100 - worst.now) * 10)))} in every 1,000 are still wrong on the first day.` : ''}`, (show) => kinds(show, 'evals'))
  const dear = [...a.byPart].filter(([id]) => a.parts.get(id)!.kind !== 'approval').sort((x, y) => y[1] - x[1])[0], c = businessCase(a, terms(s, p, design))
  if (dear && a.tech > 0) know(steps.length - 2, 'What it costs, and what it gives back', `${usd(a.tech)} a month for technology, or ${usd(a.each)} each time. ${dear[1] / a.tech > 0.2 ? `The dearest part is ${low(a.parts.get(dear[0])!.name)}, at ${usd(dear[1])}.` : 'No single part stands out.'}${a.people > 0 ? ` The people who review cost ${usd(a.people)} more.` : ''} ${c.payback ? `On careful guesses it pays for itself in about ${fmt(c.payback)} months.` : 'On careful guesses it does not pay for itself yet, so start with what would have to change.'}`, () => [dear[0]])
  return { steps, a }
}

/** A walkthrough for a design somebody drew: its core first, then one line at a time, with the reason for each part. */
function ownSteps(p: Pattern): StoryStep[] {
  const all = Object.entries(p.parts), core = all.filter(([, x]) => x.line === 'request' || x.core).map(([id]) => id), out: StoryStep[] = []
  let show = core.length ? core : all.map(([id]) => id)
  out.push({ kind: 'start', title: 'The path of one request', body: `This is the shortest way through your design. ${all.filter(([id]) => show.includes(id)).slice(0, 3).map(([, x]) => x.why).join(' ')}`, show, focus: show })
  const TITLE = { knowledge: 'What it knows', action: 'What it can do', background: 'What happens behind the scenes', control: 'What keeps it safe', request: '' }
  for (const line of ['knowledge', 'action', 'background', 'control'] as const) {
    const more = all.filter(([id, x]) => x.line === line && !show.includes(id)).map(([id]) => id)
    if (!more.length) continue
    show = [...show, ...more]
    out.push({ kind: 'fix', title: TITLE[line], body: more.map((id) => `${p.parts[id]!.name}: ${p.parts[id]!.why.charAt(0).toLowerCase()}${p.parts[id]!.why.slice(1)}`).join(' '), show, focus: more })
  }
  out.push({ kind: 'end', title: 'Ready for the lab', body: 'It handles {perDay} requests a day for {cost} a month. Now turn up the load, and take a part away.', show, focus: [] })
  return out
}
