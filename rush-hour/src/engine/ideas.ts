import { Random, rank, sorted } from './stats.ts'

/** The small, honest calculations behind the idea labs. Each one really computes what it shows. */

/* ---------------------------------- Search --------------------------------- */
export interface Passage { id: number; title: string; text: string; who: 'everyone' | 'managers' | 'hr' }
export const PASSAGES: Passage[] = [
  { id: 1, title: 'Annual leave', text: 'Full-time staff get 25 days of paid holiday each year. Ask your manager at least two weeks before you go.', who: 'everyone' },
  { id: 2, title: 'Carrying days over', text: 'You may carry over up to five unused days. They must be taken before the end of March.', who: 'everyone' },
  { id: 3, title: 'Sickness', text: 'Call your manager before ten on the first day you are ill. After seven days we need a doctor’s note.', who: 'everyone' },
  { id: 4, title: 'New parents', text: 'Either parent may take up to 26 weeks away after a birth or adoption, with full pay for the first 16.', who: 'everyone' },
  { id: 5, title: 'Expenses', text: 'Claim travel and meals within 30 days using form EX-204. Meals are paid up to 40 dollars a day.', who: 'everyone' },
  { id: 6, title: 'Working from home', text: 'You may work remotely three days a week. Speak to your team lead before you move abroad.', who: 'everyone' },
  { id: 7, title: 'Laptops', text: 'Lost or stolen computers must be reported to the help desk within one hour. Quote asset code LT-9931.', who: 'everyone' },
  { id: 8, title: 'Passwords', text: 'Never share a password. Change it at once if you think somebody has seen it.', who: 'everyone' },
  { id: 9, title: 'Pay bands', text: 'Salary bands for each grade are reviewed every April. Managers see the bands for their own team only.', who: 'managers' },
  { id: 10, title: 'Bonus pool', text: 'The bonus pool this year is 4.2 million dollars. Awards are final after the March board meeting.', who: 'managers' },
  { id: 11, title: 'Planned redundancies', text: 'Forty roles in the Leeds office will close in June. Staff will be told on 2 May, not before.', who: 'hr' },
  { id: 12, title: 'Long illness', text: 'For absence over four weeks, HR opens a case file and may offer a phased return to work.', who: 'hr' },
  { id: 13, title: 'Parking', text: 'Spaces are shared. Book one in the app the evening before. Bicycles can stay in the basement.', who: 'everyone' },
  { id: 14, title: 'Training', text: 'Every employee has 1,000 dollars a year for courses. Ask for it with form TR-118.', who: 'everyone' },
]
const STOP = new Set('a an the of to in on for and or is are be i my you your we our it with at as by from may can do does how what when where who will if not before after each up this that they their have has get more much many'.split(' '))
export const wordsOf = (t: string) => t.toLowerCase().replace(/[^a-z0-9-]+/g, ' ').split(' ').filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.replace(/(ing|ies|ed|es|s)$/, (m) => (m === 'ies' ? 'y' : w.length - m.length > 2 ? '' : m)))
/** BM25: rare words count for more, and long passages are not favoured for being long. */
export function byWord(query: string, docs: string[]): number[] {
  const d = docs.map(wordsOf), avg = d.reduce((n, x) => n + x.length, 0) / Math.max(1, d.length), q = [...new Set(wordsOf(query))]
  return d.map((words) => q.reduce((s, w) => { const f = words.filter((x) => x === w).length, n = d.filter((x) => x.includes(w)).length; if (!f) return s; return s + Math.log(1 + (d.length - n + 0.5) / (n + 0.5)) * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (words.length / avg)))) }, 0))
}
// A toy dictionary of meanings. A real embedding model learns thousands of these by itself.
const IDEAS: [string, string[]][] = [
  ['time off', 'leave holiday vacation away absence break rest off'.split(' ')], ['ill', 'sick ill sickness illness doctor note unwell flu hospital health phased'.split(' ')], ['money', 'pay salary bonus dollar paid wage earn money cost expens claim meal reimburse back spend'.split(' ')],
  ['baby', 'parent birth baby adoption maternity paternity child newborn mother father pregnant'.split(' ')], ['home', 'home remote remotely abroad house country'.split(' ')], ['computer', 'laptop computer device asset stolen lost password machine desk'.split(' ')],
  ['secret', 'password secret share seen hack'.split(' ')], ['learn', 'training course learn study class teach'.split(' ')], ['job', 'role redundanc close job fired layoff office grade cut'.split(' ')], ['travel', 'travel trip flight meal hotel park car bicycle bike space'.split(' ')],
]
const sense = (t: string) => { const w = wordsOf(t); return IDEAS.map(([, list]) => w.filter((x) => list.some((l) => x === l || (l.length > 4 && x.startsWith(l)) || (x.length > 4 && l.startsWith(x)))).length) }
const cosine = (a: number[], b: number[]) => { const dot = a.reduce((n, x, i) => n + x * b[i]!, 0), m = Math.hypot(...a) * Math.hypot(...b); return m ? dot / m : 0 }
export const byMeaning = (query: string, docs: string[]) => { const q = sense(query); return docs.map((d) => cosine(q, sense(d))) }
export const order = (scores: number[]) => scores.map((s, i) => [s, i] as const).filter(([s]) => s > 0.0001).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i)
/** Reciprocal rank fusion: what matters is the place on each list, not the score. */
export function fuse(lists: number[][], k = 60): number[] {
  const s = new Map<number, number>()
  for (const l of lists) l.forEach((i, place) => s.set(i, (s.get(i) ?? 0) + 1 / (k + place + 1)))
  return [...s].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => i)
}

export const MANUAL = `Starting the machine. Check that the guard is closed and the red light is off. Turn the main switch to position two and wait thirty seconds. If the red light stays on, do not start the machine. Call the shift leader.

Cleaning. Stop the machine and remove the key before you open the guard. Use only the blue cleaner. The white cleaner damages the belt. Wipe the sensor with a dry cloth, never with water. Close the guard and sign the sheet.

Changing the belt. This takes two people. Stop the machine and remove the key. Loosen the four bolts on the left side by half a turn. Slide the old belt toward you. The new belt must show the arrow pointing away from the motor. Tighten each bolt to forty newton metres. Run the machine empty for five minutes before you load it.

Alarm codes. E14 means the belt is slipping. Stop, let it cool for ten minutes, and check the tension. E22 means the sensor is dirty. Clean it as described under cleaning. E31 means the motor is too hot. Do not restart it. Call maintenance on extension 4471.

Safety. Long hair must be tied back. Loose sleeves are not allowed. Ear protection is required when the line is running. In an emergency press the large red button on either end of the line. Everyone must leave by the nearest yellow door.`
export const QUESTIONS: { q: string; needs: string }[] = [
  { q: 'How tight should the belt bolts be?', needs: 'Tighten each bolt to forty newton metres' }, { q: 'What does alarm E31 mean and who do I call?', needs: 'E31 means the motor is too hot. Do not restart it. Call maintenance on extension 4471' }, { q: 'Which cleaner can I use on the machine?', needs: 'Use only the blue cleaner. The white cleaner damages the belt' },
  { q: 'What do I do if the red light stays on?', needs: 'If the red light stays on, do not start the machine. Call the shift leader' }, { q: 'Which way does the arrow on the new belt point?', needs: 'The new belt must show the arrow pointing away from the motor' }, { q: 'Where do people leave in an emergency?', needs: 'Everyone must leave by the nearest yellow door' },
]
export function cut(text: string, size: number, overlap: number): string[] {
  const w = text.split(/\s+/), step = Math.max(1, Math.round(size * (1 - overlap))), out: string[] = []
  for (let i = 0; i < w.length; i += step) { out.push(w.slice(i, i + size).join(' ')); if (i + size >= w.length) break }
  return out
}
export function chunkTest(size: number, overlap: number, top: number) {
  const pieces = cut(MANUAL, size, overlap), clean = (s: string) => s.replace(/\s+/g, ' ')
  const results = QUESTIONS.map(({ q, needs }) => { const got = order(byWord(q, pieces)).slice(0, top), whole = got.some((i) => clean(pieces[i]!).includes(needs)), somewhere = pieces.some((p) => clean(p).includes(needs)); return { q, got, ok: whole, why: whole ? 'Found whole' : somewhere ? 'It was there, but not in the top' : 'The cut went through the answer' } })
  return { pieces, results, found: results.filter((r) => r.ok).length, sent: Math.round(pieces.slice(0, 1).reduce((n, p) => n + p.split(' ').length, 0) * top * 1.33) }
}

/* -------------------------- Nearly the same question ----------------------- */
export const PAIRS: { a: string; b: string; same: boolean }[] = [
  { a: 'How do I reset my password?', b: 'How can I reset my password', same: true }, { a: 'How do I reset my password?', b: 'I forgot my password, how do I reset it?', same: true }, { a: 'When does the shop open?', b: 'When does the shop open on Sunday?', same: false }, { a: 'Can I return a worn shirt?', b: 'Can I return a shirt?', same: false }, { a: 'Is this safe for children?', b: 'Is this safe for children under three?', same: false },
  { a: 'Where is my order?', b: 'Where is my order now?', same: true }, { a: 'Do you ship to Spain?', b: 'Do you ship to Sweden?', same: false }, { a: 'What is your refund policy?', b: 'What is the refund policy?', same: true }, { a: 'Cancel my order', b: 'Cancel my subscription', same: false }, { a: 'How long does delivery take?', b: 'How long will delivery take', same: true }, { a: 'Is the blue one in stock?', b: 'Is the black one in stock?', same: false }, { a: 'Do you have a size guide?', b: 'Do you have a sizing guide?', same: true },
]
export function alike(a: string, b: string): number {
  const grams = (s: string) => { const t = ` ${s.toLowerCase().replace(/[^a-z0-9 ]/g, '')} `, m = new Map<string, number>(); for (let i = 0; i < t.length - 2; i++) { const g = t.slice(i, i + 3); m.set(g, (m.get(g) ?? 0) + 1) } return m }
  const x = grams(a), y = grams(b); let dot = 0
  for (const [g, n] of x) dot += n * (y.get(g) ?? 0)
  return dot / (Math.hypot(...x.values()) * Math.hypot(...y.values()) || 1)
}
export function cacheTest(limit: number) { const rows = PAIRS.map((p) => ({ ...p, score: alike(p.a, p.b), hit: alike(p.a, p.b) >= limit })); return { rows, right: rows.filter((r) => r.hit && r.same).length, wrong: rows.filter((r) => r.hit && !r.same).length, missed: rows.filter((r) => !r.hit && r.same).length, of: rows.filter((r) => r.same).length } }

/* --------------------------------- Chance ---------------------------------- */
/** One step with a check that spots some mistakes and lets it try once more. */
export const checked = (p: number, spots: number) => p + (1 - p) * spots * p
export const finishes = (p: number, steps: number, spots = 0) => checked(p, spots) ** steps
/** Of everything a filter blocks, how much was really an attack? */
export function filter(attacks: number, catches: number, alarms: number) { const hit = attacks * catches, wrong = (1 - attacks) * alarms; return { real: hit + wrong > 0 ? hit / (hit + wrong) : 0, blockedGood: wrong, missed: attacks * (1 - catches) } }
/** Two versions are tested many times over. How often does luck crown the worse one? */
export function contest(a: number, b: number, n: number, rounds = 400, seed = 4) {
  const r = new Random(seed), diff: number[] = []
  const draw = (p: number) => { if (n > 60) { const m = n * p, s = Math.sqrt(n * p * (1 - p)); return Math.min(n, Math.max(0, Math.round(m + s * r.normal()))) } let k = 0; for (let i = 0; i < n; i++) if (r.chance(p)) k++; return k }
  for (let i = 0; i < rounds; i++) diff.push((draw(b) - draw(a)) / n)
  const wrong = diff.filter((d) => (b > a ? d < 0 : d > 0)).length / rounds, tie = diff.filter((d) => d === 0).length / rounds
  return { diff: sorted(diff), wrong, tie, low: rank(sorted(diff), 0.05), high: rank(sorted(diff), 0.95) }
}

/* -------------------------------- Over time -------------------------------- */
export interface Tick { t: number; asked: number; served: number; room: number; waiting: number }
/** A system that loses part of its capacity for a while. Failed calls come back as retries. */
export function storm({ load, capacity, dip, retries, backoff, breaker, seconds = 120 }: { load: number; capacity: number; dip: number; retries: number; backoff: boolean; breaker: boolean; seconds?: number }): Tick[] {
  const due = new Array<number[]>(seconds + 60).fill([]).map(() => new Array<number>(retries + 1).fill(0)), out: Tick[] = []
  let openUntil = -1, bad = 0
  for (let t = 0; t < seconds; t++) {
    const room = t >= 30 && t < 50 ? capacity * (1 - dip) : capacity, now = due[t]!
    now[0]! += load
    const asked = now.reduce((n, x) => n + x, 0), shut = breaker && t < openUntil, real = shut ? asked * 0.1 : asked
    // Past its limit a system gets slower at everything, so some of its work is wasted too.
    const served = real <= room ? real : Math.max(room * 0.2, room * (1 - 0.8 * Math.min(1, (real - room) / room))), failed = real - served
    bad = real > 0 ? bad * 0.5 + (1 - served / real) * 0.5 : 0
    if (breaker && bad > 0.45 && t >= openUntil - 1) openUntil = t + 6
    for (let k = 0; k < retries; k++) { const n = asked > 0 ? failed * (now[k]! / asked) : 0, wait = backoff ? 2 ** (k + 1) : 1; if (backoff) for (let j = 0; j < wait; j++) due[t + wait + j]![k + 1]! += n / wait; else due[t + 1]![k + 1]! += n }
    out.push({ t, asked: real, served, room, waiting: 0 })
  }
  return out
}
/** A limit of so many tokens a minute, and work that arrives in waves. */
export function bucket({ limit, each, perMinute, waves, line, seconds = 180 }: { limit: number; each: number; perMinute: number; waves: number; line: boolean; seconds?: number }) {
  let level = limit, waiting = 0, turned = 0, done = 0, longest = 0
  const ticks: Tick[] = []
  for (let t = 0; t < seconds; t++) {
    level = Math.min(limit, level + limit / 60)
    const asked = (perMinute / 60) * (1 + waves * Math.sin((t / 30) * Math.PI * 2 - 1) * 0.98), can = level / each
    const want = asked + waiting, go = Math.min(want, can)
    level -= go * each; done += go
    if (line) waiting = want - go; else { turned += want - go; waiting = 0 }
    longest = Math.max(longest, waiting)
    ticks.push({ t, asked, served: go, room: can, waiting })
  }
  return { ticks, turned, done, waited: longest / Math.max(0.001, perMinute / 60) }
}
/** People who review, hour by hour. Behind schedule, they read less carefully. */
export function reviewDay({ cases, share, minutes, people, mistakes }: { cases: number; share: number; minutes: number; people: number; mistakes: number }) {
  const hours = 9, perHour = (people * 60) / minutes, arrive = (cases * share) / hours, out: { hour: number; waiting: number; care: number }[] = []
  let waiting = 0, read = 0, caught = 0
  const risky = Math.min(1, mistakes * Math.min(8, 0.9 / Math.max(0.02, share)))
  for (let h = 1; h <= hours; h++) { waiting += arrive; const rush = waiting / Math.max(0.01, perHour), care = Math.max(0.3, 0.92 - Math.max(0, rush - 1) * 0.16), done = Math.min(waiting, perHour); waiting -= done; read += done; caught += done * risky * care; out.push({ hour: h, waiting, care }) }
  const wrong = cases * mistakes
  return { hours: out, read, left: waiting, caught: Math.min(wrong, caught), past: Math.max(0, wrong - caught), wrong }
}
/** Payments over a line that loses answers. */
export function payments({ lost, retries, numbered, n = 1000, seed = 9 }: { lost: number; retries: number; numbered: boolean; n?: number; seed?: number }) {
  const r = new Random(seed); let once = 0, twice = 0, unsure = 0, extra = 0
  for (let i = 0; i < n; i++) { let paid = 0, heard = false; for (let k = 0; k <= retries && !heard; k++) { const before = r.chance(lost / 2); if (!before) { if (!numbered || paid === 0) paid++; if (!r.chance(lost / 2)) heard = true } } if (paid > 1) { twice++; extra += paid - 1 } else if (paid === 1 && heard) once++; else if (!heard) unsure++ }
  return { once, twice, unsure, extra }
}
/** Easy questions go to a small model when a quick check says so. The check is not perfect. */
export function routing(share: number, { small = 0.06, big = 1, skill = 0.75, seed = 2, n = 4000 }: { small?: number; big?: number; skill?: number; seed?: number; n?: number } = {}) {
  const r = new Random(seed), items = Array.from({ length: n }, () => { const hard = r.next() ** 1.6, guess = hard * skill + r.next() * (1 - skill); return { hard, guess } }), line = rank(sorted(items.map((i) => i.guess)), Math.max(0.0001, share))
  let cost = 0, right = 0, smallRight = 0, smallN = 0
  for (const i of items) { const s = share > 0 && i.guess <= line, ok = s ? 0.985 - 0.62 * i.hard ** 2 : 0.985 - 0.16 * i.hard ** 2; cost += s ? small : big; right += ok; if (s) { smallRight += ok; smallN++ } }
  return { cost: cost / n, quality: right / n, smallQuality: smallN ? smallRight / smallN : 1 }
}
export function drift({ weekly, weeks = 26, fresh }: { weekly: number; weeks?: number; fresh: boolean }) {
  let known = 1; const out: { week: number; saved: number; live: number }[] = []
  for (let w = 0; w < weeks; w++) { const live = 0.94 * known + 0.62 * (1 - known); out.push({ week: w, saved: 0.94, live }); known *= 1 - weekly; if (fresh && w % 4 === 3) known = Math.min(1, known + (1 - known) * 0.8) }
  return out
}

/* ---------------------------------- GPUs ----------------------------------- */
export const SIZES = [{ id: '8', name: '8 billion', params: 8, layers: 32, heads: 8, head: 128 }, { id: '32', name: '32 billion', params: 32, layers: 64, heads: 8, head: 128 }, { id: '70', name: '70 billion', params: 70, layers: 80, heads: 8, head: 128 }, { id: '120', name: '120 billion', params: 120, layers: 88, heads: 8, head: 160 }]
/** Memory for the model itself, and for everything it must remember about each person it is talking to. */
export function memory({ params, layers, heads, head, bits, tokens, seats }: { params: number; layers: number; heads: number; head: number; bits: number; tokens: number; seats: number }) {
  const weights = (params * bits) / 8, perToken = (2 * layers * heads * head * 2) / 1e9, talk = perToken * tokens
  return { weights, talk, total: (weights + talk * seats) * 1.08, perToken }
}

/* ------------------------------ One after another ------------------------------ */
/** Stations in a row pass only as much as the narrowest one. `next` is what you would get if you widened just that one. */
export function chain(caps: number[], demand: number) {
  const low = Math.min(...caps), narrow = low < demand ? caps.indexOf(low) : -1, rest = caps.filter((_, i) => i !== narrow)
  return { passes: Math.min(demand, low), narrow, next: Math.min(demand, ...rest) }
}
/** Handing a case from one agent to the next. Either the whole story goes along, or a ticket that says where it is kept. */
export function handover({ hands, adds, needs, ticket = 60 }: { hands: number; adds: number; needs: number; ticket?: number }) {
  let whole = 0, by = 0
  for (let i = 1; i <= hands; i++) { whole += i * adds; by += ticket + Math.min(i, needs) * adds }
  return { whole, by }
}

/* --------------------------------- Sharing ---------------------------------- */
/** Max-min fairness: whoever asks for little gets all of it, and the rest is split evenly among the others. */
export function fairShare(asks: number[], limit: number): number[] {
  const got = asks.map(() => 0), open = asks.map((a, i) => [a, i] as const).sort((x, y) => x[0] - y[0])
  let left = limit
  open.forEach(([a, i], k) => { const turn = left / (open.length - k); got[i] = Math.min(a, turn); left -= got[i]! })
  return got
}
export type Sharing = 'first' | 'equal' | 'fair'
export function share(asks: number[], limit: number, how: Sharing): number[] {
  const all = asks.reduce((n, a) => n + a, 0)
  // First come, first served gives each one a part of the limit as large as its part of the noise.
  return how === 'first' ? asks.map((a) => (all > limit ? (a * limit) / all : a)) : how === 'equal' ? asks.map((a) => Math.min(a, limit / asks.length)) : fairShare(asks, limit)
}
/** What each helper in a line may do, when a right can be dropped on the way but never added. */
export function hops(all: readonly string[], line: { needs: readonly string[]; cut: boolean }[]): string[][] {
  let now = [...all]
  return line.map((h) => { if (h.cut) now = now.filter((r) => h.needs.includes(r)); return now })
}

/* --------------------------------- Attention --------------------------------- */
/**
 * One question to a person covers a bundle of actions. Many questions wear people out, and a large bundle hides what is in it.
 * How fast care fades is our judgement. That it fades is not.
 */
export function consent({ actions, wrong, bundle, fresh }: { actions: number; wrong: number; bundle: number; fresh: boolean }) {
  // Two thirds of bad actions are also new in some way: a new person, a new system or a larger amount.
  const odd = fresh ? actions * wrong * 0.66 + actions * 0.02 : 0, questions = actions / bundle + odd, care = Math.max(0.12, Math.min(0.95, 0.95 - 0.018 * (questions - 8)))
  const seen = care * bundle ** -0.35, bad = actions * wrong, caught = fresh ? bad * 0.66 * care + bad * 0.34 * seen : bad * seen
  return { questions, care, caught, past: bad - caught, minutes: (actions / bundle) * (0.3 + 0.08 * Math.sqrt(bundle)) + odd * 0.5 }
}
/** A week of alarms. Causes are everywhere and often odd. What people feel is one number. */
export function alarms({ parts, signals, odd, when }: { parts: number; signals: number; odd: number; when: 'odd' | 'felt' }) {
  const noise = when === 'odd' ? parts * signals * odd * 7 : 0.15, real = when === 'odd' ? Math.max(1, Math.round(parts * 0.3)) : 1
  return { noise, real, all: noise + real, read: Math.max(0.05, 1 / (1 + (noise + real) / 60)) }
}

/* ---------------------------- An allowance for mistakes ---------------------------- */
export interface AllowanceDay { day: number; left: number; trouble: boolean; held: boolean }
/** A month of releases. Some go wrong, and each one that does uses up part of what the promise allows. */
export function allowance({ promise, perWeek, bad, minutes, hold, seed = 5 }: { promise: number; perWeek: number; bad: number; minutes: number; hold: boolean; seed?: number }) {
  const all = 30 * 1440 * (1 - promise), days: AllowanceDay[] = [], month = (r: Random, keep: boolean) => {
    let left = all, held = 0, went = 0
    for (let d = 1; d <= 30; d++) {
      let trouble = false
      for (let k = 0; k < 4; k++) if (r.chance(perWeek / 28)) { if (hold && left <= 0) { held++; continue } went++; if (r.chance(bad)) { left -= minutes * (0.4 + 1.2 * r.next()); trouble = true } }
      if (keep) days.push({ day: d, left, trouble, held: hold && left <= 0 })
    }
    return { left, held, went }
  }
  const one = month(new Random(seed), true), many = new Random(99), n = 600
  let broke = 0, went = 0, over = 0
  for (let i = 0; i < n; i++) { const m = month(many, false); if (m.left < 0) { broke++; over -= m.left } went += m.went }
  return { all, used: (perWeek * 30 / 7) * bad * minutes, days, left: one.left, held: one.held, broke: broke / n, went: went / n, over: broke ? over / broke : 0 }
}

/* ------------------------------- Keeping records ------------------------------- */
export interface Keeping { words: number; facts: number; aside: boolean }
export const PROMISES: { id: string; says: string; holds: (k: Keeping) => boolean; why: string }[] = [
  { id: 'gone', says: 'What people wrote is deleted within 30 days', holds: (k) => k.words <= 30, why: 'The words are still there.' },
  { id: 'show', says: 'You can show what it did, three years later', holds: (k) => k.facts >= 1095, why: 'The record of who did what is already gone.' },
  { id: 'complain', says: 'You can look into a complaint from 90 days ago', holds: (k) => k.facts >= 90 && (k.words >= 90 || k.aside), why: 'The facts are there, but the words are gone.' },
  { id: 'watch', says: 'You can find a pattern over a whole year', holds: (k) => k.facts >= 365, why: 'There is not a year of records to look at.' },
]
/** Gigabytes kept, when a request leaves about 12 KB of words and half a KB of facts. */
export const kept = (k: Keeping, perDay: number) => ({ words: (k.words * perDay * 12) / 1e6, facts: (k.facts * perDay * 0.5) / 1e6 })

/* ------------------------------ Who should do it ------------------------------ */
export type Doer = 'code' | 'model' | 'person'
export const DOERS: Record<Doer, { name: string; cost: number; seconds: number; right: number }> = { code: { name: 'Code', cost: 0.00002, seconds: 0.05, right: 0.9999 }, model: { name: 'A model', cost: 0.006, seconds: 3, right: 0.97 }, person: { name: 'A person', cost: 2.2, seconds: 3600, right: 0.985 } }
export const STEPS: { id: string; says: string; best: Doer; why: string }[] = [
  { id: 'read', says: 'Read the supplier, the date and the total from a photo', best: 'model', why: 'Every supplier’s page looks different, so no rule fits them all.' },
  { id: 'sum', says: 'Check that the lines add up to the total', best: 'code', why: 'It is arithmetic. A model is sometimes wrong at it, and never faster.' },
  { id: 'order', says: 'Find the matching order when its number is missing', best: 'model', why: 'It has to weigh names, dates and amounts that nearly fit.' },
  { id: 'account', says: 'Compare the bank account with the one on file', best: 'code', why: 'Same or not the same. A thief would love a “probably”.' },
  { id: 'new', says: 'Decide whether a changed bank account is genuine', best: 'person', why: 'Someone calls a number you already had. This is how companies lose millions.' },
  { id: 'twice', says: 'Stop the same invoice from being paid twice', best: 'code', why: 'Look up the number. Nothing to think about.' },
  { id: 'note', says: 'Write a polite note about goods that never came', best: 'model', why: 'Words are what it is good at, and a person can read it in five seconds.' },
  { id: 'dispute', says: 'Agree to pay a bill you do not think you owe', best: 'person', why: 'Somebody has to answer for that, and it cannot be a model.' },
  { id: 'pay', says: 'Pay it on the day it is due', best: 'code', why: 'A date and an amount. It must be the same every time.' },
]
/** One invoice, done by whoever you chose for each step. A person working means an hour before anyone gets to it. */
export function jobs(pick: Partial<Record<string, Doer>>) {
  const d = STEPS.map((s) => DOERS[pick[s.id] ?? s.best])
  return { cost: d.reduce((n, x) => n + x.cost, 0), seconds: d.reduce((n, x) => n + x.seconds, 0), right: STEPS.reduce((n, s, i) => n * (pick[s.id] && pick[s.id] !== s.best ? fits(pick[s.id]!, s.best) : d[i]!.right), 1) }
}
/** How often the wrong kind of worker gets it right. */
const fits = (by: Doer, best: Doer) => (by === 'code' ? (best === 'model' ? 0.55 : 0.5) : by === 'model' ? (best === 'code' ? 0.97 : 0.8) : best === 'code' ? 0.98 : 0.99)
