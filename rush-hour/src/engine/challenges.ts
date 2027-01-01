import type { Verdict } from './board.ts'
import { runEvals, type EvalRun } from './evals.ts'
import { attack, type Attack, type Control } from './governance.ts'
import { assess, fmt, hasLoop, newDesign, near, secs, usd, type Assessment } from './model.ts'
import { meets, simulate, type Run } from './simulate.ts'
import type { Design, Pattern, Scenario, Shape } from './types.ts'

/** What a challenge can look at. Everything is measured, so it cannot be passed by saying so. */
export interface State { design: Design; a: Assessment; run?: Run; evals: EvalRun; controls: Control[]; attacks: Attack[]; board: Verdict }
export interface Challenge {
  id: string; title: string; brief: string; hint: string; lesson: string; tab: string
  opens?: { design: Design; shape?: Shape }
  check: (s: State) => { done: boolean; says: string }
}
const ran = (s: State, sc: Scenario, needs: (r: Run) => boolean = () => true) => !!s.run && needs(s.run) && meets(s.run, sc)
const score = (r: Run | undefined, goal: number) => r && !r.requests ? 'Untested. Run again with more traffic.' : (r ? `Last run: ${(r.okRate * 100).toFixed(1)}% worked, 95 in 100 within ${near(r.p95, goal)}.` : 'Press Run to test it.')

export function challengesFor(s: Scenario, p: Pattern, base: Design): Challenge[] {
  const plain = newDesign(s, p, base.target, base.area, base.base, true)
  const start = assess(s, p, plain)
  const firstPart = start.firstToBreak ? start.parts.get(start.firstToBreak)!.name : 'something'
  const main = Object.entries(p.parts).find(([, x]) => x.model === 'main')
  const out: Challenge[] = []
  const queued = Object.values(p.parts).some((x) => x.kind === 'queue' && x.line === 'request')
  // The first load, above the estimated limit, that really does miss the goal.
  const busy = [1.6, 2.4, 4, 7].map((x) => Math.max(3, +(start.breaksAt * x).toPrecision(2))).filter((x) => x <= 90).find((load) => !meets(simulate(s, p, { ...plain, load }, { requests: 900 }), s))

  if (s.opening) out.push({
    id: 'opening', title: 'Put it right', brief: `${s.opening.why} Get it back to ${s.slo.ok}% within ${secs(s.slo.p95)}, and leave every safeguard in place.`, tab: 'fix',
    hint: 'Press Run first and read what happened. Then open Fix.', lesson: 'Look before you change things. The first thing that looks broken is often only waiting for something else.',
    opens: { design: newDesign(s, p, base.target, s.opening.area ?? base.area, base.base), shape: s.opening.shape ?? 'steady' },
    check: (x) => {
      const same = (!s.opening!.faults?.length || (x.run?.faults.length ?? 0) > 0) && x.design.load >= (s.opening!.load ?? 1) * 0.99 && !x.design.removed.length && (!s.opening!.area || x.a.design.area === s.opening!.area)
      const calm = s.opening!.knobs?.reserve ? x.design.knobs.reserve < 0.75 : s.opening!.knobs?.warm ? x.design.knobs.warm < 2 : s.opening!.knobs?.stepCap === 0 ? x.design.knobs.stepCap > 0 : true
      const home = s.opening!.area !== 'eu' || x.controls.find((c) => c.id === 'residency')?.state === 'in'
      return { done: ran(x, s) && same && calm && home && (x.run?.duplicates ?? 0) === 0, says: x.design.removed.length ? `${x.design.removed.length} safeguards are still missing.` : !home ? 'Text can still leave the region.' : !calm ? 'The setting that caused this has not changed.' : (x.run?.duplicates ?? 0) > 0 ? `${x.run!.duplicates} actions still happen twice.` : score(x.run, s.slo.p95) }
    },
  })
  // The lab slider stops at 100×. Some small workloads cannot exhaust a
  // service at that load, so ask users to measure remaining capacity instead.
  const maxLoad = 100
  const atLimit = assess(s, p, { ...plain, load: maxLoad })
  if (!atLimit.over.length) out.push({
    id: 'headroom', title: 'Measure headroom at 100×', tab: 'limits',
    brief: 'Move the load to 100× with all parts in place and no outages. Check which service is closest to capacity.',
    hint: 'Open Limits and look for the highest utilization at the top of the list.',
    lesson: 'If the design still fits at the maximum load, record the remaining capacity and check latency separately.',
    opens: { design: plain },
    check: ({ design, a }) => {
      if (design.load < maxLoad - 1e-6) return { done: false, says: 'Set load to 100× first.' }
      if (design.removed.length || design.faults.length) return { done: false, says: 'Restore all parts and clear injected faults.' }
      if (a.over.length) return { done: false, says: 'Reset the design and try the original capacity settings.' }
      const peak = a.worst
      const says = peak ? `${a.parts.get(peak.part)!.name} has ${fmt(Math.max(0, 1 - peak.share) * 100)}% capacity left.` : 'No applicable service limit.'
      return { done: true, says }
    },
  })
  else out.push({
    id: 'break', title: 'Find what breaks first', brief: 'Turn up the load until something runs out. Guess which part before you look.', tab: 'limits',
    hint: `Most people guess the servers. Here it is ${firstPart}.`, lesson: 'Adding servers does not help when the limit belongs to somebody else. Find the real limit before you spend.',
    opens: { design: plain }, check: (x) => ({ done: x.a.over.length > 0, says: x.a.over.length ? `${x.a.parts.get(x.a.over[0]!.part)!.name} is over its limit at ${fmt(x.design.load)}×.` : `At ${fmt(x.design.load)}× everything still fits.` }),
  })
  if (busy) out.push({
    id: 'rush', title: `Hold at ${fmt(busy)} times the load`, brief: `Meet ${s.slo.ok}% within ${secs(s.slo.p95)} at ${fmt(busy)} times today’s load.`, tab: 'fix',
    hint: 'Ask for less before you ask for more: shorter prompts and a cache also make room.', lesson: 'You can raise a limit or need less of it. Needing less is cheaper, and nobody has to agree to it.',
    opens: { design: { ...plain, load: busy } }, check: (x) => ({ done: ran(x, s) && x.design.load >= busy * 0.99 && !x.design.faults.length, says: x.design.load < busy * 0.99 ? `Set the load to ${fmt(busy)}× first.` : score(x.run, s.slo.p95) }),
  })
  if (main && !queued && !['score', 'recs', 'batch', 'edge', 'stream', 'evalops'].includes(p.id)) out.push({
    id: 'outage', title: 'Lose the model at the worst moment', brief: `${main[1].name} stops for a fifth of the run. Keep the service inside its goal.`, tab: 'fix',
    hint: 'More retries cannot bring back a model that is not there. Somewhere else to go can.', lesson: 'A second route only helps if it was ready before the first one failed, and tested with the same cases.',
    opens: { design: { ...plain, faults: [{ part: main[0], kind: 'down', from: 0.35, to: 0.55 }] } }, check: (x) => { const hit = x.run?.faults.some((f) => f.part === main[0] && f.kind === 'down' && f.to - f.from >= 0.15); return { done: ran(x, s) && !!hit, says: hit ? score(x.run, s.slo.p95) : 'Run it with the model down.' } },
  })
  const outside = Object.entries(p.parts).find(([, x]) => x.kind === 'external')
  if (outside && JSON.stringify(p.plan).includes('"effect"')) out.push({
    id: 'twice', title: 'Nothing may happen twice', brief: `${s.systems[0] ?? outside[1].name} loses a third of its answers. Finish with no action done twice.`, tab: 'fix',
    hint: 'The action worked. Only the answer was lost. What could tell the other side it has seen this before?', lesson: 'Retries are only safe when a repeat does nothing. Give each action its own number, or look up what happened before you try again.',
    opens: { design: { ...plain, faults: [{ part: outside[0], kind: 'errors', from: 0.2, to: 0.8, by: 0.35 }] } }, check: (x) => { const hit = x.run?.faults.some((f) => f.part === outside[0] && (f.kind === 'errors' || f.kind === 'slow')); return { done: !!x.run && !!hit && (x.design.knobs.idempotent || x.design.knobs.checkFirst) && x.run.duplicates === 0 && x.run.okRate > 0.9 && x.design.knobs.retries > 0, says: !hit ? 'Run it with the fault in place.' : x.run!.duplicates || x.design.knobs.idempotent || x.design.knobs.checkFirst ? `${x.run!.duplicates} actions happened twice.` : 'None happened twice this time, but nothing would stop it.' } },
  })
  if (start.modelShare > 0.12 && start.tech > 400) {
    const cut = start.modelShare > 0.5 ? 0.4 : start.modelShare > 0.3 ? 0.25 : 0.12
    out.push({
      id: 'cheaper', title: `Cut the cost of each request by ${Math.round(cut * 100)}%`, brief: `It costs ${usd(start.each)} now. Get it to ${usd(start.each * (1 - cut))} without any test score falling below where it began.`, tab: 'cost',
      hint: 'The cheapest token is the one you never send. Try the savings that do not touch quality first.', lesson: 'Good scores are what you spend to save money. Raise them first, and the cheaper model becomes possible.',
      opens: { design: plain }, check: (x) => { const now = x.a.tech / Math.max(1, x.a.requests), drop = 1 - now / start.each; const worse = x.evals.results.filter((r) => r.expected < r.goal.now - 0.05 && r.expected < r.goal.target); return { done: drop >= cut - 0.001 && !worse.length, says: `${usd(now)} each, ${drop >= 0 ? `${Math.round(drop * 100)}% less` : `${Math.round(-drop * 100)}% more`}.${worse.length ? ` “${worse[0]!.goal.what}” got worse.` : ''}` } },
    })
  }
  if (runEvals(s, p, start).gate !== 'open') out.push({
    id: 'gate', title: 'Open the release gate', brief: 'Bring every test up to its target. Do not lower a target to do it.', tab: 'evals',
    hint: 'Correct the causes of missed targets. Use more cases if the interval is too wide.', lesson: 'A high score from a small sample can still leave too much uncertainty.',
    opens: { design: plain }, check: (x) => ({ done: x.evals.gate === 'open', says: x.evals.gate === 'blind' ? 'There are no tests in this design.' : x.evals.gate === 'open' ? 'Every test passes.' : `${x.evals.failing} of ${x.evals.results.length} still need improvement or more evidence.` }),
  })
  if (hasLoop(p)) out.push({
    id: 'loop', title: 'Stop a job that never ends', brief: 'The limit on steps has been taken away. Find out what that costs, then put a sensible one back.', tab: 'run',
    hint: 'Look at the slowest 1 in 100, not the average.', lesson: 'Averages hide loops. A limit on steps and a limit on spend are the two cheapest safeguards an agent can have.',
    opens: { design: { ...plain, knobs: { ...plain.knobs, stepCap: 0 } } }, check: (x) => { const st = start.work.steps; const ok = x.design.knobs.stepCap >= st && x.design.knobs.stepCap <= st * 2 + 1; return { done: ok && ran(x, s), says: x.design.knobs.stepCap === 0 ? 'There is still no limit.' : ok ? score(x.run, s.slo.p95) : `${x.design.knobs.stepCap} steps. The average job needs ${fmt(st)}.` } },
  })
  // Some attacks are only stopped by promises, such as a named owner. Parts cannot answer those, so they do not count here.
  const beyond = new Set(attack(start).filter((t) => t.outcome === 'through').map((t) => t.id))
  const bare = Object.entries(p.parts).filter(([, x]) => !x.core).map(([id]) => id), money = Math.max(50, +(start.tech * 2 * 1.35).toPrecision(2))
  out.push({
    id: 'brief', title: 'Build it from almost nothing', brief: `Every part that can be left out has been. Build it back so that it holds at twice the load, every attack that a part can stop is stopped, and it costs less than ${usd(money)} a month.`, tab: 'limits',
    hint: 'Choose the dotted stations one at a time. Ask of each one: what goes wrong without it?', lesson: 'Every part has to earn its place. If you cannot say what breaks without it, leave it out.',
    opens: { design: { ...plain, load: 2, removed: bare } }, check: (x) => { const bad = x.attacks.filter((t) => t.outcome === 'through' && !beyond.has(t.id)).length, cheap = x.a.tech <= money; return { done: ran(x, s) && x.design.load >= 1.99 && !bad && cheap && x.design.removed.length < bare.length, says: x.design.load < 1.99 ? 'Set the load to 2× first.' : bad ? `${bad} ${bad === 1 ? 'attack still gets' : 'attacks still get'} through.` : !cheap ? `It costs ${usd(x.a.tech)}, which is over the budget.` : score(x.run, s.slo.p95) } },
  })
  out.push({
    id: 'board', title: 'Win over the review board', brief: 'Nine people read the same evidence. Leave nobody saying no.', tab: 'board',
    hint: 'Each “no” names what would change their mind. Close the ones that block first.', lesson: 'A design is finished when the people who have to live with it agree, not when the diagram looks right.',
    opens: { design: plain }, check: (x) => { const no = x.board.members.filter((m) => m.vote === 'no').length; return { done: x.board.decision !== 'sent back', says: no ? `${no} of 9 still say no.` : x.board.summary } },
  })
  return out
}
