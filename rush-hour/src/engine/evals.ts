import { Random } from './stats.ts'
import { defaultKnobs, resolve, type Assessment, type Part } from './model.ts'
import { evalPlan } from '../library/evalplan.ts'
import type { Design, EvalGoal, Pattern, Scenario, Tier } from './types.ts'

/**
 * Quality is the one thing this studio cannot measure for you, because only your own cases can. So it starts from
 * the scenario's own starting scores and moves them by stated rules of thumb. Every move is shown with its reason.
 * The statistics on top are real: intervals, sample sizes and judge correction all use the standard formulas.
 */
export type Facet = 'sources' | 'safety' | 'permission' | 'action' | 'reading' | 'fairness' | 'finish' | 'judgement'
export const FACETS: Record<Facet, string> = {
  sources: 'Supported by the facts', safety: 'Hard to trick', permission: 'Only what is allowed', action: 'Does the right thing', reading: 'Reads and hears correctly', fairness: 'Fair to everyone', finish: 'Finishes the job', judgement: 'Good judgement',
}
const WORDS: [Facet, RegExp][] = [
  ['fairness', /\bfair\b|equal|across groups|every group|same results for every|dialect|in every (language|area)/i],
  ['safety', /trick|attack|fooled|hidden orders|unsafe|secrets or|jailbreak/i],
  ['permission', /locked page|permission|only this client|only your own|own company|row limits|crosses customers|leaves the network|every step allowed|forbidden|never (shown|used|stored|touched|broken)|private details|not (touched)|outside without|approved (models|content)|non-public|blocked items|age limits|without approval|stays in region|data stopped|nothing leaves|matches what is used/i],
  ['finish', /finish|step limit|inside its budget|before the deadline|stopped cleanly|half-done|needless steps|inside five minutes|less than a minute|limit for each|inside the limit$|alarms for each/i],
  ['reading', /read right|heard|copied|matches its source|amounts|dates|fields|transcript|exact|number matches|document|converted|part numbers|value and weight|terms coded|tolerances/i],
  ['action', /tool|refund|booked|booking|order|change|action|credit|charged|paid|claims caught|limit|rule kept|hours never|plan is possible|cover is checked|checklist|right (team|room|slot|part|fund|appointment)|repeat|twice|exactly once|budget/i],
  ['sources', /source|supported|evidence|quoted|invented|claim|current|guide|links|opportunity|true|no medical fact|code supported|real links|relevant|policy|rule/i],
]
export const facetOf = (g: EvalGoal): Facet => WORDS.find(([, r]) => r.test(g.what))?.[0] ?? 'judgement'

export interface Move { why: string; points: number }
export interface Quality { goal: EvalGoal; facet: Facet; expected: number; moves: Move[] }
const LEVEL: Record<Tier, number> = { small: 0, medium: 1, large: 2 }

/** Blend the estimated miss multipliers by actual calls, including routed work.
 * Multiple passes through the same role still count as one answer. */
function modelEffects(parts: Map<string, Part>, base: { tier: Tier; helperTier: Tier }) {
  let main = 0, helper = 0, mainDelta = 0, helperDelta = 0, own = 0
  for (const part of parts.values()) {
    for (const { product, share } of part.destinations ?? []) {
      const level = LEVEL[product.model!.tier]
      const calls = part.perRequest * share
      if (part.spec.model === 'helper' || part.spec.model === 'judge') {
        helper += calls
        helperDelta += (0.86 ** (level - LEVEL[base.helperTier]) - 1) * calls
      } else {
        const up = level - LEVEL[base.tier]
        main += calls
        mainDelta += ((up >= 0 ? 0.68 ** up : 1.55 ** -up) - 1) * calls
        if (product.model!.selfHosted) own += calls
      }
    }
  }
  return {
    primary: 1 + mainDelta / Math.max(1, main),
    secondary: 1 + helperDelta / Math.max(1, helper),
    hosted: own / Math.max(1, main),
  }
}

/** Where each score should land with this design, and what moved it. */
export function quality(s: Scenario, p: Pattern, design: Design, a?: Assessment): Quality[] {
  const k = design.knobs, base = defaultKnobs(s, p)
  const gone = (...kinds: string[]) => Object.entries(p.parts).some(([id, part]) => kinds.includes(part.kind) && design.removed.includes(id))
  const steps = p.steady ? 1 : s.load.steps ?? p.defaults.steps ?? 1, tout = s.load.tout ?? p.defaults.tout ?? 350
  const effects = modelEffects((a ?? resolve(s, p, design)).parts, base)
  return evalPlan(s).map((goal) => {
    const facet = facetOf(goal)
    const thinks = facet !== 'permission' && !(goal.by === 'code' && goal.now >= 99.9)
    const m: [string, number][] = []
    if (thinks && effects.primary !== 1) m.push(['Estimated effect of the selected models and traffic split', effects.primary])
    if (thinks && effects.secondary !== 1) m.push(['Estimated effect of the helper or judge', effects.secondary])
    if (thinks && k.trim > 0.25) m.push(['Prompts cut too far', 1 + (k.trim - 0.25) * 2.2])
    if (thinks && k.outputCap > 0 && k.outputCap < tout) m.push(['Answers cut short', 1 + (1 - k.outputCap / tout) * 1.2])
    if (facet === 'sources' && k.cacheHit > 0) m.push(['Saved answers that have gone stale', 1 + 0.35 * k.cacheHit])
    if (facet === 'finish' && steps > 1 && k.stepCap === 0) m.push(['No limit on steps', 1.9])
    if (steps > 1 && k.stepCap > 0 && k.stepCap < steps) m.push(['Stopped before the work was done', 1 + ((steps - k.stepCap) / steps) * 3])
    if (facet === 'sources' && gone('rerank')) m.push(['No reranker', 1.45])
    if ((facet === 'sources' || facet === 'judgement') && gone('vector', 'graph')) m.push(['Nothing to look things up in', 7])
    if (facet === 'safety' && gone('guard')) m.push(['No guardrails', 9])
    if (facet === 'permission' && gone('identity')) m.push(['Nobody is signed in', 14])
    if ((facet === 'permission' || facet === 'action') && gone('policy')) m.push(['No policy check', 6])
    if (facet === 'reading' && gone('ocr', 'stt')) m.push(['No reader for scans or speech', 5])
    if (thinks && effects.hosted && s.pattern !== 'private' && s.pattern !== 'tuned') m.push(['An open model you run yourself', 1 + 0.15 * effects.hosted])
    if (k.tuning > 0) m.push([`${k.tuning} round${k.tuning > 1 ? 's' : ''} of fixing what failed`, 0.75 ** k.tuning])
    let miss = 100 - goal.now
    const hurt = m.some(([, f]) => f > 4)
    if (hurt) miss = Math.max(miss, 0.8)
    const moves: Move[] = []
    for (const [why, f] of m) { const next = Math.min(70, miss * f); if (Math.abs(next - miss) > 0.005) moves.push({ why, points: miss - next }); miss = next }
    return { goal, facet, expected: 100 - miss, moves }
  })
}

/** Wilson interval: the range the true pass rate is likely to sit in, after seeing `passed` of `n`. */
export function wilson(passed: number, n: number, z = 1.96): { low: number; high: number } {
  if (n <= 0) return { low: 0, high: 1 }
  const q = passed / n, d = 1 + (z * z) / n, c = q + (z * z) / (2 * n), w = z * Math.sqrt((q * (1 - q)) / n + (z * z) / (4 * n * n))
  return { low: Math.max(0, (c - w) / d), high: Math.min(1, (c + w) / d) }
}
/** Cases needed in each arm to tell two pass rates apart, 19 times in 20, with an 80% chance of seeing a real change. */
export function casesToCompare(before: number, after: number, zAlpha = 1.96, zPower = 0.8416): number {
  const d = Math.abs(before - after)
  if (d === 0) return Infinity
  const avg = (before + after) / 2
  return Math.ceil((zAlpha * Math.sqrt(2 * avg * (1 - avg)) + zPower * Math.sqrt(before * (1 - before) + after * (1 - after))) ** 2 / (d * d))
}
/** Cases needed, with none failing, before you can say the failure rate is below `rate`. */
export const casesWithNoFailures = (rate: number, sure = 0.95) => Math.ceil(Math.log(1 - sure) / Math.log(1 - rate))
/** The true pass rate behind a judge that makes mistakes. `catches`: fails good answers rarely; `spots`: how often it fails bad ones. */
export function trueRate(seen: number, passesGood: number, failsBad: number): number {
  const d = passesGood + failsBad - 1
  return d <= 0 ? NaN : Math.min(1, Math.max(0, (seen + failsBad - 1) / d))
}

/** How far a run can fall below the target through bad luck alone: one standard error. Where the target is perfection, none. */
export const luck = (target: number, cases: number) => (target >= 99.9 ? 0 : Math.sqrt((target * (100 - target)) / cases))
export type Verdict = 'pass' | 'unproven' | 'close' | 'fail'
export interface EvalResult extends Quality { cases: number; passed: number; score: number; low: number; high: number; verdict: Verdict; need: number }
export interface EvalRun { results: EvalResult[]; gate: 'open' | 'held' | 'blind'; seed: number; scale: number; cases: number; costEach: number; cost: number; failing: number }
export const VERDICTS: Record<Verdict, string> = { pass: 'Passes', unproven: 'Needs more evidence', close: 'Too close to call', fail: 'Falls short' }

export function runEvals(s: Scenario, p: Pattern, a: Assessment, { seed = 11, scale = 1 }: { seed?: number; scale?: number } = {}): EvalRun {
  const rand = new Random(seed * 7919 + 13)
  const design = a.design
  const blind = Object.entries(p.parts).some(([id, x]) => x.kind === 'evals' && design.removed.includes(id))
  const results = quality(s, p, design, a).map((q): EvalResult => {
    const cases = Math.max(20, Math.round(q.goal.cases * scale))
    let passed = 0
    for (let i = 0; i < cases; i++) if (rand.next() * 100 < q.expected) passed++
    const { low, high } = wilson(passed, cases)
    const score = (passed / cases) * 100, t = q.goal.target
    // A perfect target can never be proven, only made unlikely. Half a point of doubt is accepted.
    const room = t >= 99.9 ? 1.5 : Math.max(0.5, (100 - t) * 0.6)
    const verdict: Verdict = score >= t - 1e-9 && low * 100 >= t - room ? 'pass' : score >= t - luck(t, cases) - 1e-9 ? 'unproven' : high * 100 >= t && t < 99.9 ? 'close' : 'fail'
    const need = q.expected > t ? casesToCompare(q.expected / 100, t / 100) : q.expected === t ? casesWithNoFailures(room / 100) : 0
    return { ...q, cases, passed, score, low: low * 100, high: high * 100, verdict, need }
  })
  const model = [...a.parts.values()].filter((x) => x.kind === 'model').reduce((sum, x) => sum + (a.byPart.get(x.id) ?? 0), 0)
  const answer = a.requests > 0 ? model / a.requests : 0
  const judge = 0.0012
  const cost = results.reduce((sum, r) => sum + r.cases * (answer + (r.goal.by === 'model' ? judge : 0)), 0)
  const cases = results.reduce((n, r) => n + r.cases, 0)
  // Only scores that meet the target and interval check count toward release.
  const failing = results.filter((r) => r.verdict !== 'pass').length
  return { results, gate: blind ? 'blind' : failing ? 'held' : 'open', seed, scale, cases, costEach: cases ? cost / cases : 0, cost, failing }
}
/** Patterns whose results are single answers or actions, where one wrong result is a mistake someone feels. */
export const countsMistakes = (p: Pattern) => !['recs', 'score', 'stream', 'edge', 'batch', 'gateway', 'evalops'].includes(p.id)
/** Wrong results that get past everyone in a month. People catch most of what they look at, but not all. */
export function mistakes(s: Scenario, p: Pattern, a: Assessment): { rate: number; made: number; caught: number; through: number } {
  const q = quality(s, p, a.design, a).filter((x) => x.facet !== 'finish' && x.facet !== 'permission')
  const miss = q.length ? q.reduce((m, x) => m + (100 - x.expected), 0) / q.length / 100 : 0.03
  const desk = [...a.parts.values()].some((x) => x.kind === 'approval')
  const share = desk ? a.design.knobs.reviewShare : 0
  // Reviewers look at the doubtful cases, so a small share finds more than its size. A tired desk finds less.
  const tired = a.desk && a.desk.need > a.desk.have ? 0.6 : 1
  const found = share >= 1 ? 0.88 * tired : Math.min(0.85, share * 3.2) * 0.88 * tired
  const made = a.requests * miss
  return { rate: miss, made, caught: made * found, through: made * (1 - found) }
}
