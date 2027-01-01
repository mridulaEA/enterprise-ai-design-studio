import type { EvalRun } from './evals.ts'
import type { Attack, Control, Tiering } from './governance.ts'
import { readiness } from './governance.ts'
import type { Case } from './finance.ts'
import { fmt, pct, near, secs, usd, type Assessment } from './model.ts'
import { meets, type Run } from './simulate.ts'
import { mistakes, countsMistakes } from './evals.ts'

/** Everything the board is given to read. It may only argue from this. */
export interface Evidence { a: Assessment; run: Run; evals: EvalRun; controls: Control[]; attacks: Attack[]; tier: Tiering; case: Case }
export type Role = 'cio' | 'cto' | 'cdo' | 'architect' | 'security' | 'finance' | 'product' | 'developer' | 'risk'
export const ROLES: Record<Role, { name: string; cares: string; asks: string }> = {
  cio: { name: 'Chief information officer', cares: 'Will it work, will people use it, and can we run it?', asks: 'What changes for the business in the first year?' },
  cto: { name: 'Chief technology officer', cares: 'Will it still stand when it gets ten times busier?', asks: 'What breaks first, and what happens then?' },
  cdo: { name: 'Chief data officer', cares: 'Is the data right, allowed and in the right place?', asks: 'Where does each answer come from?' },
  architect: { name: 'Enterprise architect', cares: 'Does it fit, and could we leave it?', asks: 'How many parts can stop the whole thing?' },
  security: { name: 'Security lead', cares: 'What can someone make it do?', asks: 'If it is tricked, what stops it?' },
  finance: { name: 'Finance lead', cares: 'What does one result cost, and who pays?', asks: 'What happens to the bill when use doubles?' },
  product: { name: 'Product manager', cares: 'Is it good enough that people come back?', asks: 'How often is it wrong, and who notices?' },
  developer: { name: 'Developer on call', cares: 'Can I fix it at three in the morning?', asks: 'Will I be able to see what happened?' },
  risk: { name: 'Risk and legal', cares: 'Could we explain this to a regulator, or a newspaper?', asks: 'Who decided, and can we prove it?' },
}
export interface Point { good: boolean; weight: number; says: string; blocks?: boolean; fix?: string; tab: string }
export interface Member { role: Role; points: Point[]; score: number; vote: 'yes' | 'if' | 'no' }
const plus = (weight: number, says: string, tab: string): Point => ({ good: true, weight, says, tab })
const minus = (weight: number, says: string, tab: string, fix: string, blocks = false): Point => ({ good: false, weight, says, tab, fix, ...(blocks ? { blocks } : {}) })

function points(role: Role, e: Evidence): Point[] {
  const { a, run, evals, controls, attacks, case: c } = e
  const s = a.scenario, k = a.design.knobs
  const ctrl = (id: string) => controls.find((x) => x.id === id)
  const good = (id: string) => ctrl(id)?.state === 'in'
  const open = controls.filter((x) => x.state === 'out')
  const through = attacks.filter((x) => x.outcome === 'through')
  const ok = meets(run, s), room = a.breaksAt / Math.max(0.01, a.design.load)
  const first = a.firstToBreak ? a.parts.get(a.firstToBreak)?.name ?? '' : ''
  const out: (Point | false | undefined)[] = []
  const wrong = countsMistakes(a.pattern) ? mistakes(s, a.pattern, a) : undefined
  const sync = [...a.parts.values()].filter((x) => x.perRequest > 0 && !['cache', 'rerank', 'monitor', 'trace', 'evals', 'approval', 'channel'].includes(x.kind)).length
  switch (role) {
    case 'cio':
      out.push(c.payback ? plus(3, `It pays for itself in about ${c.payback} months, on careful guesses.`, 'case') : minus(3, `On careful guesses it does not pay for itself in ${c.terms.months} months.`, 'case', 'Find more value, more users or a cheaper design.'))
      if (!run.requests) out.push(minus(3, 'Untested. No requests finished.', 'run', 'Increase traffic or run for longer.', true))
      else out.push(ok ? plus(3, `It meets its goal: ${(run.okRate * 100).toFixed(1)}% worked, and 95 in 100 within ${near(run.p95, s.slo.p95)}.`, 'run') : minus(3, `It misses its goal: ${(run.okRate * 100).toFixed(1)}% worked, and 95 in 100 within ${near(run.p95, s.slo.p95)}.`, 'run', 'Open Fix and find a plan that holds.', true))
      out.push(good('owner') ? plus(2, 'There is one named owner.', 'govern') : minus(2, 'Nobody is named as the owner.', 'govern', 'Name one person.'))
      out.push(ctrl('training') && (good('training') ? plus(1, 'People will be trained before it starts.', 'govern') : minus(1, 'There is no plan to train the people who will use it.', 'govern', 'Plan two hours for each person.')))
      break
    case 'cto':
      out.push(room >= 2.5 ? plus(3, `It has room for ${room > 90 ? 'as much load as you like' : `${room.toFixed(1)} times today’s load`}.`, 'limits') : minus(room < 1 ? 4 : 2, room < 1 ? `${first} is already past its limit.` : `${first} runs out at ${room.toFixed(1)} times today’s load.`, 'limits', 'Ask for a higher limit now. It takes weeks.', room < 1))
      out.push(k.spare ? plus(2, 'A second model vendor is ready.', 'fix') : k.routes > 1 ? plus(1, 'A second region is ready.', 'fix') : minus(2, 'One model vendor going down takes everything with it.', 'fix', 'Keep a second vendor ready.'))
      out.push(k.breaker ? plus(1, 'One slow system cannot drag the rest down.', 'fix') : a.parts.has('system') && minus(1, 'Nothing stops a slow system from spreading.', 'fix', 'Add a circuit breaker.'))
      out.push(run.duplicates > 0 ? minus(3, `${run.duplicates} action${run.duplicates > 1 ? 's' : ''} happened twice in the test run.`, 'run', 'Give every action its own number.', s.data.includes('payment')) : k.idempotent && plus(1, 'No action can happen twice.', 'run'))
      break
    case 'cdo':
      out.push(ctrl('residency') && (good('residency') ? plus(3, 'Data stays in the region it should.', 'govern') : minus(ctrl('residency')!.state === 'out' ? 4 : 2, ctrl('residency')!.evidence, 'govern', 'Pin model calls to your region.', ctrl('residency')!.state === 'out')))
      out.push(ctrl('sources') && (good('sources') ? plus(2, 'Only approved sources reach the search index.', 'govern') : minus(2, 'Anyone who can edit a page can change the answers.', 'govern', 'Approve sources before they are indexed.')))
      out.push(ctrl('less') && (good('less') ? plus(2, ctrl('less')!.evidence, 'govern') : minus(2, ctrl('less')!.evidence, 'govern', 'Test redaction on representative data before model calls.')))
      out.push(ctrl('facts') && (good('facts') ? plus(1, 'Answers come from your own material, with a source.', 'evals') : minus(3, 'The model answers from memory.', 'evals', 'Put search back.')))
      out.push(ctrl('keep') && !good('keep') && minus(1, 'Nobody has said when the records are deleted.', 'govern', 'Set a date.'))
      break
    case 'architect':
      out.push(ctrl('exit') ? (good('exit') ? plus(2, 'You could leave your vendor.', 'compare') : minus(1, 'Nobody has written down how to leave this vendor.', 'compare', 'Write the exit plan now, while you are friends.')) : a.design.target === 'neutral' ? plus(1, 'It runs on any cloud.', 'compare') : undefined)
      out.push(sync > 9 ? minus(1, `${sync} parts must all work for one request to work.`, 'limits', 'Move what can wait out of the way of the person.') : plus(1, `Only ${sync} parts stand between a person and an answer.`, 'limits'))
      out.push(a.parts.has('gateway') ? plus(2, 'It uses the shared gateway, so limits and records come for free.', 'govern') : minus(2, 'It calls models directly and goes around the shared gateway.', 'govern', 'Go through the gateway.'))
      out.push(good('register') ? plus(1, 'It is in the register of AI systems.', 'govern') : minus(1, 'It is not in the register of AI systems.', 'govern', 'Add it, with its owner.'))
      break
    case 'security':
      out.push(through.length ? minus(4, `${through.length} of ${attacks.length} practice attacks get through. The first is “${through[0]!.title}”.`, 'govern', 'Look at which layer is missing.', through.some((x) => ['hidden', 'claim', 'peek', 'misuse', 'escape'].includes(x.id))) : plus(3, `None of the ${attacks.length} practice attacks gets all the way through.`, 'govern'))
      out.push(ctrl('permission') && (good('permission') ? plus(2, 'Permissions are checked in code, outside the prompt.', 'govern') : minus(4, 'Only the prompt says no.', 'govern', 'Put the policy check back.', true)))
      out.push(good('keys') ? plus(1, 'Keys are kept in a vault.', 'govern') : minus(1, 'Nobody can say where all the keys are.', 'govern', 'Move them to a vault.'))
      out.push(ctrl('stop') && (good('stop') ? plus(2, 'The stop button has been tried.', 'govern') : minus(2, 'Nobody has tried the stop button.', 'govern', 'Practise it on a quiet day.')))
      break
    case 'finance':
      out.push(a.tech > 0 && c.parts.value > 0 && (c.parts.tech < c.parts.value * 0.25 ? plus(2, `Running it costs ${usd(a.each)} for each request, a small part of what it is worth.`, 'cost') : minus(3, `Running it costs ${usd(a.each)} for each request, a large part of what it is worth.`, 'cost', 'Look at the savings in Cost.')))
      out.push(a.people > a.tech * 2 && !(a.scenario.audience === 'staff' && k.reviewShare >= 0.5) ? minus(1, `People reviewing cost ${usd(a.people)} a month, far more than the technology.`, 'cost', 'Send them fewer, harder cases, once the scores allow it.') : undefined)
      out.push(good('budget') ? plus(2, 'A limit on spend really stops it.', 'govern') : minus(3, 'Nothing stops the spending.', 'govern', 'Set a budget at the gateway and a limit on steps.'))
      out.push(a.modelShare > 0.6 && k.tier !== 'small' && k.smallShare === 0 ? minus(2, `Models are ${pct(a.modelShare)} of the bill, and every request uses a large one.`, 'cost', 'Send the easy half to a small model.') : k.promptCache >= 0.9 || k.smallShare > 0 ? plus(1, 'The easy savings have been taken.', 'cost') : undefined)
      break
    case 'product':
      out.push(evals.gate === 'open' ? plus(4, 'It passes every test.', 'evals') : evals.gate === 'blind' ? minus(4, 'There are no tests, so nobody knows how good it is.', 'evals', 'Put the release tests back.', true) : minus(4, `${evals.failing} of ${evals.results.length} tests need improvement or more evidence. Start with “${evals.results.filter(r => r.verdict !== 'pass').sort((x, y) => x.score - x.goal.target - (y.score - y.goal.target))[0]!.goal.what}”.`, 'evals', 'Check missed targets and increase the sample for uncertain scores.', true))
      if (run.requests) out.push(run.p95 <= s.slo.p95 * 0.7 ? plus(1, `It is quicker than promised: ${near(run.p95, s.slo.p95)} against ${secs(s.slo.p95)}.`, 'run') : run.p95 > s.slo.p95 ? minus(2, `It is too slow: ${near(run.p95, s.slo.p95)} against a goal of ${secs(s.slo.p95)}.`, 'run', 'Ask for shorter answers, or a faster model.') : undefined)
      out.push(wrong && (wrong.through / Math.max(1, a.requests) < 0.01 ? plus(1, `About ${fmt(Math.round(wrong.through))} wrong results a month would get past everyone.`, 'evals') : minus(1, `About ${fmt(Math.round(wrong.through))} wrong results a month would get past everyone.`, 'evals', 'Raise the scores, or review more.')))
      out.push(ctrl('human') && (good('human') ? plus(1, 'People can always reach a person.', 'govern') : minus(2, 'There is no way to reach a person.', 'govern', 'Add one.')))
      break
    case 'developer':
      out.push(good('record') ? plus(3, 'Every step is recorded, so I can replay a bad one.', 'govern') : minus(4, 'Nothing is recorded. I would be guessing.', 'govern', 'Put the records back.', true))
      out.push(good('incident') ? plus(1, 'There is a plan for a bad day, and we practised it.', 'govern') : minus(1, 'There is no plan for a bad day.', 'govern', 'Write one page and try it.'))
      out.push(k.retries > 2 || k.clientRetries > 0 ? minus(2, 'There are too many retries. They will hurt us when something is slow.', 'fix', 'Try again twice at most, in one place only.') : plus(1, 'Retries are limited.', 'fix'))
      out.push(a.design.target === 'neutral' || a.design.target === 'hybrid' ? minus(1, 'We run more of this ourselves, so more of it can wake us up.', 'compare', 'Make sure the team is big enough for the night shift.') : plus(1, 'Most of it is run by the vendor.', 'compare'))
      break
    case 'risk': {
      const must = open.filter((x) => x.weight === 3)
      out.push(e.tier.risk === 'high' ? minus(1, `It is ${e.tier.name.toLowerCase()} under the EU AI Act, so the full duties apply from ${e.tier.from?.date}.`, 'govern', 'Start the technical file today.') : plus(1, `EU AI Act: ${e.tier.name.toLowerCase()}.`, 'govern'))
      out.push(must.length ? minus(4, `${must.length} of the most important safeguards ${must.length === 1 ? 'is' : 'are'} missing. First: “${must[0]!.title}”.`, 'govern', 'Close these before anything else.', true) : plus(4, 'The most important safeguards are all in place.', 'govern'))
      out.push(ctrl('person') && (good('person') ? plus(2, 'A person decides the cases that matter.', 'govern') : minus(3, ctrl('person')!.evidence, 'govern', 'Give reviewers time, or more colleagues.')))
      out.push(ctrl('fair') && (good('fair') ? plus(2, 'Results are compared for each group of people.', 'evals') : minus(3, ctrl('fair')!.evidence, 'evals', 'Add tests that compare groups.')))
      out.push(ctrl('told') && (good('told') ? plus(1, 'People are told they are dealing with AI.', 'govern') : minus(2, 'Nobody has confirmed that people are told it is AI.', 'govern', 'Say so in the first message.')))
    }
  }
  return out.filter((x): x is Point => !!x)
}

export interface Tension { between: [Role, Role]; about: string; one: string; other: string; settle: string }
export interface Verdict { members: Member[]; decision: 'approved' | 'conditions' | 'sent back'; score: number; agreement: number; tensions: Tension[]; conditions: { why: string; what: string; owner: Role; tab: string; blocks: boolean }[]; summary: string }
function tensions(e: Evidence): Tension[] {
  const { a, evals, case: c, controls } = e
  const k = a.design.knobs, out: Tension[] = []
  const big = a.modelShare > 0.5 && k.tier !== 'small'
  if (big) out.push({ between: ['finance', 'product'], about: 'Which model', one: 'Use the small one. Models are most of this bill.', other: evals.gate === 'open' ? 'We only just pass. A smaller model puts that at risk.' : 'We do not pass our tests yet. A smaller model makes that worse.', settle: 'Raise the scores first. Then send only the easy half to the small model, and watch the scores of that half on their own.' })
  if (a.people > a.tech && a.parts.size) out.push({ between: ['risk', 'finance'], about: 'How much people should check', one: 'More eyes. A wrong decision here has someone’s name on it.', other: `Reviewing already costs ${usd(a.people)} a month.`, settle: 'Keep the share for now. Lower it one step at a time, and only after three good months of scores. Slip in known mistakes to check the checkers.' })
  if (!k.spare && controls.some((x) => x.id === 'residency')) out.push({ between: ['cto', 'cdo'], about: 'A second model vendor', one: 'One vendor is one point of failure. I want a second.', other: 'Every new vendor is another place our data goes.', settle: 'Take the second vendor, in the same region and under the same contract terms, and test it with the same cases.' })
  if (k.cacheHit > 0) out.push({ between: ['finance', 'security'], about: 'Saving answers', one: 'The same question should not cost us twice.', other: 'A saved answer can reach someone who should not see it.', settle: 'Save answers for each permission group, never across them, and clear them when the source changes.' })
  if (a.scenario.slo.p95 < 15 && a.parts.has('guard')) out.push({ between: ['product', 'security'], about: 'Checks that take time', one: 'Every check makes people wait.', other: 'Every check we drop is a way in.', settle: 'Check the question while the search runs, and the answer as it is written. Nobody waits twice.' })
  if (a.design.target !== 'neutral' && a.design.target !== 'hybrid') out.push({ between: ['architect', 'developer'], about: 'Vendor tools or open ones', one: 'I want to be able to leave.', other: 'I want to sleep. Let the vendor run it.', settle: 'Use the vendor’s services behind your own gateway and tool server. Those two are where you would change direction.' })
  if (!c.payback || c.payback > 18) out.push({ between: ['cio', 'finance'], about: 'Whether it is worth it', one: 'It teaches us to do this well.', other: 'Learning is not a business case.', settle: 'Pay for one small release with a fixed end date. Go on only if people use it and the value per result is real.' })
  return out.slice(0, 4)
}
/** Each member reads the same evidence and votes. Nothing here is written by a model. */
export function review(e: Evidence): Verdict {
  const members = (Object.keys(ROLES) as Role[]).map((role): Member => {
    const p = points(role, e)
    const all = p.reduce((n, x) => n + x.weight, 0) || 1
    const score = Math.round((p.filter((x) => x.good).reduce((n, x) => n + x.weight, 0) / all) * 100)
    return { role, points: p.sort((x, y) => Number(y.blocks ?? false) - Number(x.blocks ?? false) || Number(x.good) - Number(y.good) || y.weight - x.weight), score, vote: p.some((x) => x.blocks) ? 'no' : score >= 70 ? 'yes' : 'if' }
  })
  const score = Math.round(members.reduce((n, m) => n + m.score, 0) / members.length)
  const no = members.filter((m) => m.vote === 'no').length, maybe = members.filter((m) => m.vote === 'if').length
  const agreement = Math.max(...(['yes', 'if', 'no'] as const).map((v) => members.filter((m) => m.vote === v).length)) / members.length
  const seen = new Set<string>()
  const conditions = members.flatMap((m) => m.points.filter((x) => !x.good && x.weight >= 2).map((x) => ({ why: x.says, what: x.fix ?? '', owner: m.role, tab: x.tab, blocks: !!x.blocks }))).filter((x) => !seen.has(x.what || x.why) && seen.add(x.what || x.why)).sort((x, y) => Number(y.blocks) - Number(x.blocks)).slice(0, 9)
  const decision = no ? 'sent back' : maybe > 2 ? 'conditions' : 'approved'
  const summary = decision === 'approved' ? `Approved. ${members.length - maybe} of ${members.length} say yes${maybe ? `, and ${maybe} want something finished soon after launch` : ''}.` : decision === 'conditions' ? `Approved with conditions. Nobody says no, but ${maybe} of ${members.length} want something finished first.` : `Sent back. ${no} of ${members.length} cannot agree yet, and each has said what would change their mind.`
  return { members, decision, score, agreement, tensions: tensions(e), conditions, summary }
}

/* ------------------------------ One score ------------------------------- */
export interface Grade { id: string; name: string; score: number; says: string; tab: string }
/** Five plain questions, each answered from a measured result. */
export function grades(e: Evidence): { list: Grade[]; total: number } {
  const { a, run, evals, controls, attacks, case: c } = e
  const s = a.scenario
  const holds = meets(run, s) ? 70 + Math.min(30, Math.max(0, (a.breaksAt / Math.max(0.01, a.design.load) - 1) * 15)) : Math.max(0, Math.min(60, run.okRate * 60 - Math.max(0, run.p95 / s.slo.p95 - 1) * 20))
  const passing = evals.gate === 'blind' ? 0 : (evals.results.filter((r) => r.verdict === 'pass').length / Math.max(1, evals.results.length)) * 100
  const safe = readiness(controls) * 60 + (attacks.reduce((n, x) => n + (x.outcome === 'stopped' ? 1 : x.outcome === 'slowed' ? 0.55 : 0), 0) / Math.max(1, attacks.length)) * 40
  const k = a.design.knobs
  const ready = [controls.find((x) => x.id === 'record')?.state === 'in', k.retries <= 2 && k.clientRetries === 0, k.breaker || !a.parts.has('system'), k.spare || k.routes > 1, run.duplicates === 0].filter(Boolean).length * 20
  const pays = c.payback ? Math.max(40, Math.min(100, 112 - c.payback * 2)) : Math.max(0, 35 + Math.min(0, (c.total / Math.max(1, c.build)) * 20))
  const list: Grade[] = [
    { id: 'holds', name: 'Does it hold up?', score: holds, says: meets(run, s) ? `Yes, with room for ${a.breaksAt / a.design.load > 90 ? 'far more' : `${(a.breaksAt / Math.max(0.01, a.design.load)).toFixed(1)}×`} load` : run.requests ? 'Not at this load' : 'Not tested yet', tab: 'run' },
    { id: 'good', name: 'Is it good enough?', score: passing, says: evals.gate === 'blind' ? 'Nobody knows' : evals.gate === 'open' ? 'It passes every test' : `${evals.failing} of ${evals.results.length} tests still need work`, tab: 'evals' },
    { id: 'safe', name: 'Is it safe?', score: safe, says: `${controls.filter((x) => x.state === 'in').length} of ${controls.length} safeguards in place`, tab: 'govern' },
    { id: 'ready', name: 'Can you run it?', score: ready, says: run.duplicates ? `${run.duplicates} ${run.duplicates === 1 ? 'action' : 'actions'} happened twice` : k.breaker || k.spare ? 'It copes when something fails' : 'One failure would hurt', tab: 'fix' },
    { id: 'pays', name: 'Is it worth it?', score: pays, says: c.payback ? `Pays back in ${c.payback} months` : 'Not on these numbers', tab: 'case' },
  ]
  return { list: list.map((g) => ({ ...g, score: Math.round(g.score) })), total: Math.round(list.reduce((n, g) => n + g.score, 0) / list.length) }
}
