import { controls, held } from './governance.ts'
import { luck, quality, type Quality } from './evals.ts'
import { assess, defaultKnobs, fmt, hasLoop, newDesign, pct, usd, type Assessment } from './model.ts'
import { meets, simulate, type Run, type RunOptions } from './simulate.ts'
import type { Design, Knobs, Pattern, Scenario, Tier } from './types.ts'

export type Group = 'Make room' | 'Ask for less' | 'Survive a failure' | 'Raise quality' | 'Spend less' | 'Put a safeguard back'
export interface Fix {
  id: string; group: Group; title: string; does: string
  /** What you give up. Every fix has one. */
  price: string
  effort: 'a setting' | 'days' | 'weeks'
  apply: (d: Design) => Design
}
const set = (k: Partial<Knobs>) => (d: Design): Design => ({ ...d, knobs: { ...d.knobs, ...k } })
const TIERS: Tier[] = ['small', 'medium', 'large']
const TIER_WORD: Record<Tier, string> = { small: 'small', medium: 'middle', large: 'strongest' }

/** Every change worth trying on this design. */
export function candidates(s: Scenario, p: Pattern, design: Design, a: Assessment, run?: Run): Fix[] {
  const k = design.knobs, base = defaultKnobs(s, p)
  const parts = [...a.parts.values()]
  const has = (kind: string) => parts.some((x) => x.kind === kind)
  const nameOf = (id: string) => a.parts.get(id)?.name ?? p.parts[id]?.name ?? id
  const out: Fix[] = []
  const add = (when: unknown, f: Fix) => { if (when) out.push(f) }
  const own = s.pattern === 'private'
  const main = parts.find((x) => x.spec.model === 'main')
  const loops = hasLoop(p), patient = s.slo.p95 >= 120 || ['docs', 'batch', 'author', 'evalops', 'crew', 'code', 'notes', 'creative'].includes(p.id)
  const hits = JSON.stringify(p.plan).includes('"hit"') && has('cache')
  const tokens = a.uses.filter((u) => u.kind === 'tokens'), servers = a.uses.filter((u) => u.kind === 'servers' && a.parts.get(u.part)!.kind !== 'model'), caps = a.uses.filter((u) => u.kind === 'cap' && !u.soft && u.raise?.length)
  const top = (l: typeof a.uses) => [...l].sort((x, y) => y.share - x.share)[0]

  add(tokens.length && k.quotaStep < 3 && !own, { id: 'quota', group: 'Make room', title: 'Ask for a higher model limit', does: 'The vendor lets you send more tokens each minute.', price: 'They can say no, or take two weeks. Ask before you need it.', effort: 'days', apply: set({ quotaStep: k.quotaStep + 1 }) })
  add(own && k.quotaStep < 3, { id: 'gpus', group: 'Make room', title: 'Get more GPU servers', does: 'More people can be answered at the same moment.', price: 'You pay for them day and night, and they can be hard to get.', effort: 'weeks', apply: set({ quotaStep: k.quotaStep + 1 }) })
  add(tokens.length && k.routes < 2 && !own, { id: 'route', group: 'Make room', title: 'Use the same model in a second region', does: 'Each region has its own limit, so you get twice the room.', price: 'Check that your data may go there.', effort: 'days', apply: set({ routes: 2 }) })
  const cap = top(caps)
  add(cap && k.capStep < 3, { id: 'caps', group: 'Make room', title: `Raise the limit on ${cap ? nameOf(cap.part) : ''}`, does: `${cap?.what ?? ''} goes up a step, and so do the other service limits.`, price: 'A request to the vendor. Allow a few days.', effort: 'days', apply: set({ capStep: k.capStep + 1 }) })
  const stuck = top(a.uses.filter((u) => u.kind === 'cap' && !u.soft && u.rejects && !u.raise?.length && a.parts.get(u.part)!.kind !== 'external'))
  if (stuck && stuck.share > 0.7) {
    const part = a.parts.get(stuck.part)!
    const room = part.options.filter((o) => o.id !== part.product.id).map((o) => { const b = assess(s, p, { ...design, products: { ...design.products, [part.id]: o.id } }); return { o, share: Math.max(0, ...b.uses.filter((u) => u.part === part.id).map((u) => u.share)), usd: b.byPart.get(part.id) ?? 0 } }).filter((x) => x.share < stuck.share * 0.6).sort((x, y) => x.usd - y.usd)[0]
    if (room) add(true, { id: `room-${part.id}`, group: 'Make room', title: `Use ${room.o.name} for ${part.name}`, does: `${part.product.name} stops at ${fmt(stuck.limit)} ${stuck.unit}, and that cannot be raised. This one has room for more.`, price: room.o.open ? 'You run it yourself, so its bad nights are yours.' : 'Moving takes work, and the new one has its own limits.', effort: 'weeks', apply: (d) => ({ ...d, products: { ...d.products, [part.id]: room.o.id } }) })
  }
  const server = top(servers)
  add(server && k.serverStep < 3, { id: 'servers', group: 'Make room', title: 'Allow more servers', does: `${server ? nameOf(server.part) : ''} can grow further when it is busy.`, price: 'You pay for what runs. It also lets a fault grow further.', effort: 'a setting', apply: set({ serverStep: k.serverStep + 1 }) })
  add(k.warm < 3 && !['batch', 'evalops'].includes(p.id), { id: 'warm', group: 'Make room', title: 'Keep three times the servers ready', does: 'They are already running when the rush arrives, so nobody waits for one to start.', price: 'You pay for them on quiet nights too.', effort: 'a setting', apply: set({ warm: 3 }) })

  add(hits && k.cacheHit < 0.3, { id: 'cache', group: 'Ask for less', title: 'Answer repeated questions from the cache', does: 'About three in ten questions have been asked before. They skip the model.', price: 'A saved answer can be out of date. Clear it when the facts change, and never share one between people with different rights.', effort: 'days', apply: set({ cacheHit: 0.3 }) })
  add(k.trim < 0.25, { id: 'trim', group: 'Ask for less', title: 'Send the model a quarter less text', does: 'Shorter instructions, fewer passages and a summary of old messages.', price: 'Cut further than this and answers get worse.', effort: 'days', apply: set({ trim: 0.25 }) })
  add(tokens.length && k.reserve === 0 && !own && main?.product.model?.reserve && !patient, { id: 'reserve', group: 'Make room', title: 'Reserve capacity for the busiest hour', does: 'You buy a fixed amount of room that nobody else can use. The rest still pays by the token.', price: 'You pay for it every hour of every day, busy or not. It buys certainty, not savings.', effort: 'weeks', apply: set({ reserve: 1, spill: true }) })
  add(k.reserve > 0 && !k.spill, { id: 'spill', group: 'Make room', title: 'Let the overflow pay by the token', does: 'When your own capacity is full, the rest goes to the shared lane instead of being turned away.', price: 'The bill is no longer flat. It follows the load again.', effort: 'a setting', apply: set({ spill: true }) })
  add(k.promptCache < 0.9 && !own, { id: 'prefix', group: 'Ask for less', title: 'Put the unchanging text first', does: 'The vendor can reuse the start of the prompt, and charges far less for it.', price: 'Nothing that changes may come before the fixed part.', effort: 'a setting', apply: set({ promptCache: 0.9 }) })
  add(k.tier !== 'small' && k.smallShare < 0.5 && !own, { id: 'route-small', group: 'Ask for less', title: 'Send the easy half to a small model', does: 'A quick check decides which questions are easy.', price: 'Some hard questions will look easy. Watch those scores.', effort: 'weeks', apply: set({ smallShare: 0.5 }) })
  add(a.work.tout > 120 && !k.outputCap && !['author', 'code'].includes(p.id), { id: 'short', group: 'Ask for less', title: 'Ask for shorter answers', does: 'Writing is the slow and expensive part of a model’s work.', price: 'Cut too short, an answer loses its reasons.', effort: 'a setting', apply: set({ outputCap: Math.round(a.work.tout * 0.75) }) })
  add(loops && (k.stepCap === 0 || k.stepCap > a.work.steps + 2), { id: 'steps', group: 'Ask for less', title: 'Set a tighter limit on steps', does: 'A job that goes round in circles is stopped, and says what it tried.', price: 'A few hard jobs will be handed to a person.', effort: 'a setting', apply: set({ stepCap: Math.max(2, Math.round((s.load.steps ?? p.defaults.steps ?? 1) * 1.5) + 1) }) })
  add(patient && k.batchShare < 0.6 && !own && main, { id: 'batch', group: 'Spend less', title: 'Send work that can wait at the half-price rate', does: 'Six in ten jobs go in the slow lane, which costs half and has its own limit.', price: 'It may take hours. Only for work nobody is waiting for.', effort: 'days', apply: set({ batchShare: 0.6 }) })

  add(!k.spare && main && !own, { id: 'spare', group: 'Survive a failure', title: 'Keep a second model vendor ready', does: 'When the first one fails, calls go to the second.', price: 'You must test your prompts on both, for ever.', effort: 'weeks', apply: set({ spare: true }) })
  add(own && !k.spare, { id: 'spare-own', group: 'Survive a failure', title: 'Keep a second model server ready', does: 'When the first one fails, calls go to the second.', price: 'A second set of GPUs, mostly idle.', effort: 'weeks', apply: set({ spare: true }) })
  add(!k.breaker, { id: 'breaker', group: 'Survive a failure', title: 'Add a circuit breaker', does: 'When half of the recent calls to a system fail, it stops calling for ten seconds and lets the other side recover.', price: 'Some calls that might have worked are never tried.', effort: 'days', apply: set({ breaker: true }) })
  const outside = has('external') && (design.faults.some((f) => a.parts.get(f.part)?.kind === 'external') || (run && Object.entries(run.parts).some(([id, x]) => a.parts.get(id)?.kind === 'external' && x.failed > 5)))
  add(outside && !(k.defer && k.breaker && k.giveUp < 4), { id: 'shield', group: 'Survive a failure', title: 'Shield yourself from a slow system', does: 'Give up on it sooner, try again only once, stop calling while it struggles, and finish the work later.', price: 'People hear “accepted” instead of “done” for a while.', effort: 'weeks', apply: set({ giveUp: 3, retries: 1, breaker: true, defer: true }) })
  add(k.giveUp > 4, { id: 'sooner', group: 'Survive a failure', title: 'Give up on slow systems sooner', does: 'Wait three times the normal time, not six, before trying again.', price: 'A slow but working answer is sometimes thrown away.', effort: 'a setting', apply: set({ giveUp: 3 }) })
  add(k.retries > 2, { id: 'calm', group: 'Survive a failure', title: 'Try again only twice', does: 'Each layer’s retries multiply. Fewer is often safer.', price: 'A short hiccup is a little more likely to be seen.', effort: 'a setting', apply: set({ retries: 2 }) })
  add(k.clientRetries > 0, { id: 'apps', group: 'Survive a failure', title: 'Stop the apps from trying again', does: 'People’s phones and browsers no longer pile on when things are slow.', price: 'The person has to press the button again.', effort: 'days', apply: set({ clientRetries: 0 }) })
  add(k.retries < 2, { id: 'again', group: 'Survive a failure', title: 'Try again twice when a call fails', does: 'Most failures last less than a second.', price: 'More load at the worst moment.', effort: 'a setting', apply: set({ retries: 2 }) })
  add(!k.idempotent && JSON.stringify(p.plan).includes('"effect"'), { id: 'once', group: 'Survive a failure', title: 'Give every action its own number', does: 'If the same number arrives twice, the second one does nothing.', price: 'The other system has to support it, or you keep a list yourself.', effort: 'days', apply: set({ idempotent: true }) })
  add(!k.checkFirst && !k.idempotent && JSON.stringify(p.plan).includes('"effect"'), { id: 'look', group: 'Survive a failure', title: 'Check before trying again', does: 'When an answer gets lost, it looks up whether the action happened. Only if it did not does it try again. While it cannot find out, it changes nothing.', price: 'One more call at a bad moment. It works even when the other system cannot spot a repeat.', effort: 'days', apply: set({ checkFirst: true }) })
  add(has('external') && !k.defer, { id: 'defer', group: 'Survive a failure', title: 'When a system is down, take it now and finish later', does: 'Reads use the last known copy, marked as old. Changes wait in line.', price: 'Someone may hear “done” before it is. Say “accepted” instead.', effort: 'weeks', apply: set({ defer: true }) })
  const hurt = new Set([...design.faults.filter((f) => f.kind === 'down' || f.kind === 'slow').map((f) => f.part), ...(run ? Object.entries(run.parts).filter(([, x]) => x.failed > 3 && x.turnedAway < x.failed / 2).map(([id]) => id) : [])])
  for (const id of hurt) {
    const part = a.parts.get(id)
    if (!part || ['model', 'external', 'channel', 'approval', 'app', 'worker'].includes(part.kind) || k.standby.includes(id)) continue
    add(true, { id: `standby-${id}`, group: 'Survive a failure', title: `Keep a second live copy of ${part.name}`, does: 'It runs in another region and takes over at once.', price: 'You pay for it twice, and the two must be kept in step.', effort: 'weeks', apply: (d) => ({ ...d, knobs: { ...d.knobs, standby: [...d.knobs.standby, id] } }) })
  }

  const t = TIERS.indexOf(k.tier)
  add(t < 2 && main, { id: 'stronger', group: 'Raise quality', title: `Use the ${TIER_WORD[TIERS[t + 1]!]} model`, does: 'Fewer mistakes on hard cases.', price: 'It costs several times more, and it is slower.', effort: 'a setting', apply: set({ tier: TIERS[t + 1]! }) })
  add(k.tuning < 5 && main, { id: 'tune', group: 'Raise quality', title: 'Read what failed, and fix the causes', does: 'Group a hundred failures, fix the biggest group, and test again. Each round removes about a quarter of the mistakes.', price: 'About a week of someone who knows the work.', effort: 'weeks', apply: set({ tuning: k.tuning + 1 }) })
  add(k.helperTier === 'small' && parts.some((x) => x.spec.model === 'helper' || x.spec.model === 'judge'), { id: 'helper', group: 'Raise quality', title: 'Use a stronger second model', does: 'The one that reads or checks makes fewer mistakes.', price: 'It costs more on every request.', effort: 'a setting', apply: set({ helperTier: 'medium' }) })

  add(t > 0 && main, { id: 'smaller', group: 'Spend less', title: `Use the ${TIER_WORD[TIERS[t - 1]!]} model`, does: 'Much cheaper, and faster too.', price: 'More mistakes. Prove it on your own tests first.', effort: 'a setting', apply: set({ tier: TIERS[t - 1]! }) })
  add(k.warm > 0, { id: 'follow', group: 'Spend less', title: 'Let servers follow demand', does: 'They start when it gets busy and stop when it is quiet.', price: 'A sudden rush waits a minute for the next one.', effort: 'a setting', apply: set({ warm: 0 }) })
  add(!k.arm && servers.length && design.target !== 'hybrid', { id: 'arm', group: 'Spend less', title: 'Move servers to ARM processors', does: 'About a fifth cheaper for the same work.', price: 'Rebuild your containers once.', effort: 'days', apply: set({ arm: true }) })
  add(k.commit < 0.6, { id: 'commit', group: 'Spend less', title: 'Commit to a year for the steady part', does: 'About 28% off six tenths of what runs all the time.', price: 'You pay even if you stop using it.', effort: 'days', apply: set({ commit: 0.6 }) })
  const dear = [...a.byPart].filter(([id]) => { const x = a.parts.get(id)!; return x.kind !== 'model' && x.kind !== 'approval' && x.kind !== 'identity' }).sort((x, y) => y[1] - x[1])[0]
  if (dear && dear[1] > a.tech * 0.12) {
    const part = a.parts.get(dear[0])!
    const others = part.options.filter((o) => o.id !== part.product.id)
    const priced = others.map((o) => { const d2 = { ...design, products: { ...design.products, [part.id]: o.id } }; return { o, usd: assess(s, p, d2).byPart.get(part.id) ?? Infinity } }).filter((x) => x.usd < dear[1] * 0.85).sort((x, y) => x.usd - y.usd)[0]
    if (priced) add(true, { id: `swap-${part.id}`, group: 'Spend less', title: `Use ${priced.o.name} for ${part.name}`, does: `${priced.o.blurb} It costs ${usd(priced.usd)} a month here, against ${usd(dear[1])}.`, price: priced.o.open ? 'You run it yourself, so its bad nights are yours.' : 'Moving takes work, and the new one has its own limits.', effort: 'weeks', apply: (d) => ({ ...d, products: { ...d.products, [part.id]: priced.o.id } }) })
  }
  const usual = base.reviewShare
  add(has('approval') && usual > 0 && k.reviewShare > usual * 1.5, { id: 'review-back', group: 'Make room', title: 'Send people only the cases they can read', does: `From ${pct(k.reviewShare)} of cases back to ${pct(usual)}, chosen by how doubtful they are.`, price: 'Someone has to agree which cases do not need a person.', effort: 'a setting', apply: set({ reviewShare: usual }) })
  add(has('approval') && k.reviewShare > usual * 0.5 && usual > 0, { id: 'less-review', group: 'Spend less', title: 'Send fewer cases to a person', does: `From ${pct(k.reviewShare)} down to ${pct(k.reviewShare * 0.5)}.`, price: 'More mistakes get past.', effort: 'a setting', apply: set({ reviewShare: k.reviewShare * 0.5 }) })

  for (const id of design.removed) { const x = p.parts[id]; if (x) add(true, { id: `back-${id}`, group: 'Put a safeguard back', title: `Put ${x.name} back`, does: x.why, price: 'A little more time and money on each request.', effort: 'days', apply: (d) => ({ ...d, removed: d.removed.filter((r) => r !== id) }) }) }
  return out
}

/* ------------------------------- Judging --------------------------------- */
export interface Judged { a: Assessment; run: Run; ok: boolean; cost: number; miss: number; safeguards: Set<string> }
export function judge(s: Scenario, p: Pattern, design: Design, o: RunOptions = {}): Judged {
  const a = assess(s, p, design)
  const run = simulate(s, p, design, { requests: 900, ...o })
  const q = quality(s, p, design, a)
  return { a, run, ok: meets(run, s), cost: a.tech, miss: q.reduce((m, x) => m + (100 - x.expected), 0) / Math.max(1, q.length), safeguards: held(controls(a)) }
}
export interface Option extends Omit<Judged, 'a' | 'run' | 'safeguards'> { fix: Fix; design: Design; okRate: number; p95: number; duplicates: number; costChange: number; missChange: number; loses: string[]; gain: number }
/** Distance from the goal: 0 when met. Failures weigh most, then slowness. */
const gap = (j: { run: Run }, s: Scenario) => Math.max(0, s.slo.ok - j.run.okRate * 100) * 3 + Math.max(0, j.run.p95 / s.slo.p95 - 1) * 20 + Math.max(0, j.run.okRate * 100 < 50 ? 30 : 0)

function rate(s: Scenario, p: Pattern, design: Design, base: Judged, fix: Fix, o: RunOptions): Option {
  const next = fix.apply(design)
  const j = judge(s, p, next, o)
  const loses = [...base.safeguards].filter((c) => !j.safeguards.has(c))
  return { fix, design: next, ok: j.ok, cost: j.cost, miss: j.miss, okRate: j.run.okRate, p95: j.run.p95, duplicates: j.run.duplicates, costChange: j.cost - base.cost, missChange: j.miss - base.miss, loses, gain: gap(base, s) - gap(j, s) }
}
/** Tries every fix on its own. Runs one step at a time so a page can stay responsive. */
export function* tryAll(s: Scenario, p: Pattern, design: Design, o: RunOptions = {}): Generator<{ done: number; of: number }, { base: Judged; options: Option[] }> {
  const base = judge(s, p, design, o)
  const list = candidates(s, p, design, base.a, base.run)
  const options: Option[] = []
  for (const [i, f] of list.entries()) { options.push(rate(s, p, design, base, f, o)); yield { done: i + 1, of: list.length } }
  return { base, options: order(options, base) }
}
const order = (l: Option[], base: Judged) => l.sort((x, y) => Number(x.loses.length > 0) - Number(y.loses.length > 0) || (base.ok ? 0 : Number(y.ok) - Number(x.ok)) || (base.ok ? x.cost - y.cost : Math.abs(y.gain - x.gain) > 0.5 ? y.gain - x.gain : x.cost - y.cost))

export interface Plan { steps: Option[]; ok: boolean; design: Design; before: Judged; after: Judged; tried: number }
const MAKES_ROOM = new Set<Group>(['Make room', 'Ask for less', 'Survive a failure', 'Put a safeguard back'])
/** Builds the shortest list of fixes that meets the goal: take the best one, try again, then drop any that turned out not to matter. */
export function* findPlan(s: Scenario, p: Pattern, design: Design, o: RunOptions = {}, most = 5): Generator<{ step: number; done: number; of: number }, Plan> {
  const before = judge(s, p, design, o)
  let now = design, here = before, tried = 0
  const steps: Option[] = []
  while (!here.ok && steps.length < most) {
    const list = candidates(s, p, now, here.a, here.run).filter((f) => MAKES_ROOM.has(f.group) && f.id !== 'less-review')
    let best: Option | undefined
    for (const [i, f] of list.entries()) {
      const r = rate(s, p, now, here, f, o); tried++
      if (!r.loses.length && r.gain > 0.05 && (!best || (r.ok && !best.ok) || (r.ok === best.ok && (r.ok ? r.cost < best.cost : r.gain > best.gain + 0.3 || (r.gain > best.gain - 0.3 && r.cost < best.cost))))) best = r
      yield { step: steps.length + 1, done: i + 1, of: list.length }
    }
    if (!best) break
    steps.push(best); now = best.design; here = judge(s, p, now, o)
  }
  // Is every step still needed?
  for (let i = steps.length - 2; i >= 0 && here.ok && steps.length > 1; i--) {
    const without = steps.filter((_, j) => j !== i).reduce((d, x) => x.fix.apply(d), design)
    const j = judge(s, p, without, o); tried++
    if (j.ok) { steps.splice(i, 1); now = without; here = j }
  }
  return { steps, ok: here.ok, design: now, before, after: here, tried }
}

/** The least work that should bring every score up to its target: rounds of fixing first, a stronger model only if needed. */
/** Aims a little above the target, because a design that only just reaches it fails half the time. */
const short = (x: Quality) => x.expected < (x.goal.target >= 99.9 ? 99.85 : x.goal.target + 0.5 * luck(x.goal.target, x.goal.cases))
export interface QualityPlan { ok: boolean; tier: Tier; tuning: number; design: Design; costChange: number; still: string[]; options: { tier: Tier; tuning: number; ok: boolean; slow: boolean; cost: number; short: number }[] }
export function qualityPlan(s: Scenario, p: Pattern, design: Design): QualityPlan {
  const now = assess(s, p, design).tech
  const options: QualityPlan['options'] = []
  for (const tier of TIERS.slice(TIERS.indexOf(design.knobs.tier))) for (let tuning = design.knobs.tuning; tuning <= 9; tuning++) {
    const d = set({ tier, tuning })(design)
    const a = assess(s, p, d)
    const n = quality(s, p, d, a).filter(short).length, slow = a.latency.p95 > s.slo.p95 * 0.97
    options.push({ tier, tuning, ok: n === 0 && !slow, slow, cost: a.tech, short: n })
  }
  const tierOf = (x: { tier: Tier }) => TIERS.indexOf(x.tier)
  // A week of someone's time is worth about as much as 2,500 dollars of running cost here.
  const score = (o: QualityPlan['options'][number]) => (o.ok ? 0 : 1e9 + o.short * 1e8 + (o.slow && tierOf(o) > tierOf({ tier: design.knobs.tier }) ? 1e10 : 0)) + (o.cost - now) + (o.tuning - design.knobs.tuning) * 2500
  const best = [...options].sort((x, y) => score(x) - score(y))[0]!
  const d = set({ tier: best.tier, tuning: best.tuning })(design)
  return { ok: best.ok, tier: best.tier, tuning: best.tuning, design: d, costChange: best.cost - now, still: quality(s, p, d).filter(short).map((x) => x.goal.what), options }
}
export interface Saving extends Option { taken: boolean; reason: string }
/** Takes savings one at a time, largest first, and keeps only those that hold the goal, the tests and every safeguard. */
export function* findSavings(s: Scenario, p: Pattern, design: Design, o: RunOptions = {}): Generator<{ done: number; of: number }, { taken: Saving[]; left: Saving[]; design: Design; before: Judged; after: Judged }> {
  const before = judge(s, p, design, o)
  const scores = (d: Design) => new Map(quality(s, p, d).map((x) => [x.goal.what, x]))
  const start = scores(design)
  /** A score that passes must keep passing. One that is already short may not fall any further. */
  const harm = (d: Design): string => {
    for (const [what, x] of scores(d)) {
      const was = start.get(what)!.expected, t = x.goal.target - 0.15
      if (was >= t && x.expected < t) return `“${what}” would fall below its target.`
      if (was < t && x.expected < was - 0.2) return `“${what}” is already short of its target, and would fall further. Fix quality first.`
    }
    return ''
  }
  let now = design, here = before
  const taken: Saving[] = [], left: Saving[] = []
  const money = candidates(s, p, design, before.a, before.run).filter((f) => f.group === 'Spend less' || f.group === 'Ask for less')
  const sized = money.map((f) => ({ f, save: before.cost - assess(s, p, f.apply(design)).tech })).filter((x) => x.save > before.cost * 0.001).sort((x, y) => y.save - x.save)
  for (const [i, { f }] of sized.entries()) {
    if (f.id === 'smaller' && taken.some((t) => t.fix.id === 'route-small')) { yield { done: i + 1, of: sized.length }; continue }
    const r = rate(s, p, now, here, f, o)
    const reason = r.loses.length ? 'It would remove a safeguard.' : before.ok && !r.ok ? 'The system would miss its goal.' : harm(r.design) ? harm(r.design) : r.costChange >= 0 ? 'It saves nothing once the others are in place.' : ''
    if (reason) left.push({ ...r, taken: false, reason })
    else { taken.push({ ...r, taken: true, reason: '' }); now = r.design; here = judge(s, p, now, o) }
    yield { done: i + 1, of: sized.length }
  }
  return { taken, left, design: now, before, after: here }
}

/* ------------------------------- Searches -------------------------------- */
export interface Limit { load: number; fails: 'errors' | 'slow' | 'nothing'; run?: Run; tried: { load: number; ok: boolean; okRate: number; p95: number }[] }
/** Turns the load up until the goal is missed, then narrows it down. */
export function* findLimit(s: Scenario, p: Pattern, design: Design, o: RunOptions = {}): Generator<{ done: number; of: number }, Limit> {
  const tried: Limit['tried'] = []
  let failing: Run | undefined
  const test = (load: number) => { const run = simulate(s, p, { ...design, load, faults: [] }, { requests: 900, ...o, faults: [] }); const ok = meets(run, s); tried.push({ load, ok, okRate: run.okRate, p95: run.p95 }); if (!ok) failing = run; return ok }
  let low = 0, high = Infinity, x = Math.max(0.1, Math.min(60, assess(s, p, { ...design, load: 1 }).breaksAt * 0.8 || 1))
  const of = 9
  for (let i = 0; i < of; i++) {
    if (test(x)) low = x; else high = x
    yield { done: i + 1, of }
    if (low >= 100) return { load: 100, fails: 'nothing', tried }
    if (high === Infinity) x = Math.min(100, x * 1.7)
    else if (low === 0) { x /= 1.9; if (x < 0.05) break } else { if (high / low < 1.06) break; x = Math.sqrt(low * high) }
  }
  return { load: low, fails: failing ? (failing.p95 > s.slo.p95 && failing.okRate * 100 >= s.slo.ok - 0.5 ? 'slow' : 'errors') : 'nothing', ...(failing ? { run: failing } : {}), tried: tried.sort((a, b) => a.load - b.load) }
}
export interface Weak { part: string; name: string; okRate: number; lost: number; p95: number; recovers: boolean; matters: 'stops' | 'hurts' | 'fine' }
/** Takes away one part at a time for a fifth of the run, and counts who notices. */
export function* weakPoints(s: Scenario, p: Pattern, design: Design, o: RunOptions = {}): Generator<{ done: number; of: number }, Weak[]> {
  const a = assess(s, p, design)
  const base = simulate(s, p, { ...design, faults: [] }, { requests: 900, ...o, faults: [] })
  const list = [...a.parts.values()].filter((x) => x.kind !== 'channel' && x.perRequest > 0)
  const out: Weak[] = []
  for (const [i, x] of list.entries()) {
    const run = simulate(s, p, design, { requests: 900, ...o, faults: [{ part: x.id, kind: 'down', from: 0.3, to: 0.5 }] })
    const lost = Math.max(0, base.okRate - run.okRate)
    const tail = run.moments.slice(-12), good = tail.reduce((n, m) => n + m.ok, 0), all = tail.reduce((n, m) => n + m.ok + m.bad, 0)
    out.push({ part: x.id, name: x.name, okRate: run.okRate, lost, p95: run.p95, recovers: all === 0 || good / all > 0.97, matters: lost > 0.08 ? 'stops' : lost > 0.01 || run.p95 > s.slo.p95 ? 'hurts' : 'fine' })
    yield { done: i + 1, of: list.length }
  }
  return out.sort((x, y) => y.lost - x.lost || y.p95 - x.p95)
}
/** Runs a stepwise search to the end, for scripts and tests. */
export function finish<T>(g: Generator<unknown, T>): T { let r = g.next(); while (!r.done) r = g.next(); return r.value }
/** The same design on each platform, on equal terms. */
export const across = (s: Scenario, p: Pattern, d: Design) => (['aws', 'azure', 'gcp', 'hybrid', 'neutral'] as const).map((target) => ({ target, design: { ...newDesign(s, p, target, d.area, d.base), load: d.load, knobs: d.knobs, removed: d.removed, faults: d.faults } }))
