import { useEffect, useMemo, useState } from 'react'
import { across } from '../../engine/fixes.ts'
import { TARGETS } from '../../engine/exports.ts'
import { assess, fmt, newDesign, near, pct, usd } from '../../engine/model.ts'
import { meets, type Run } from '../../engine/simulate.ts'
import { concepts } from '../../library/cards.ts'
import { drills } from '../../library/drills.ts'
import { patternById } from '../../library/patterns.ts'
import { KNOWS, plan, WANTS, WHO, type Step } from '../../library/paths.ts'
import { disciplines, scenarioById, scenarios, sectors } from '../../library/scenarios.ts'
import { Rows } from '../charts.tsx'
import { loads, TransitMap } from '../map.tsx'
import { go, href } from '../route.ts'
import { choosePlatform, store, useStore } from '../store.ts'
import { Choice, Pick, Slide, Status } from '../ui.tsx'
import { quickRun } from '../lab/use.ts'

const HERO = ['bank-dispute', 'ins-fnol', 'shop-assistant', 'care-triage', 'corp-invoices', 'make-quality', 'gov-sovereign', 'rel-outage']
export function Home() {
  const target = useStore((s) => s.target), area = useStore((s) => s.area), base = useStore((s) => s.base)
  const [id, setId] = useState('bank-dispute'), [load, setLoad] = useState(1), s = scenarioById.get(id)!, p = patternById.get(s.pattern)!
  const design = useMemo(() => ({ ...newDesign(s, p, target, area, base, true), load }), [s, p, target, area, base, load])
  const a = useMemo(() => assess(s, p, design), [s, p, design])
  const [run, setRun] = useState<Run>(() => quickRun(s, p, design, 'steady', 7, 600))
  useEffect(() => { const t = setTimeout(() => setRun(quickRun(s, p, design, 'steady', 7, 600)), 160); return () => clearTimeout(t) }, [s, p, design])
  const full = a.over[0], ok = meets(run, s), lost = 1 - run.okRate
  return <>
    <section className="hero">
      <div className="intro"><h1>See what stops at rush hour</h1><p className="lead">{scenarios.length} real business uses of AI, drawn as working systems. Turn up the load and watch where one stops. Then fix it, price it on five platforms and take the plan with you.</p></div>
      <div className="mapbox"><TransitMap pattern={p} scenario={s} a={a} load={loads(p, a)} run={run} busy={load} products onPick={() => go('lab', id)} label={`A live map of ${s.title}. Opens the lab.`} /></div>
      <div className="console"><div><Pick label="System" value={id} options={HERO.map((h) => [h, `${scenarioById.get(h)!.title} (${scenarioById.get(h)!.sector})`] as [string, string])} onChange={(v) => { setId(v); setLoad(1) }} />
        <Slide label="Load" log min={0.5} max={50} value={load} onChange={(v) => setLoad(Math.abs(v - 1) < 0.05 ? 1 : v)} show={`${fmt(load)}× today`} marks={[{ at: 1, text: 'Today' }, ...(Number.isFinite(a.breaksAt) ? [{ at: Math.min(50, a.breaksAt), text: 'Breaks', kind: 'severe' }] : [])]} />
        <p className="says" aria-live="polite"><Status is={full || !ok ? 'severe' : a.worst && a.worst.share > 0.72 ? 'busy' : 'good'} /> {full ? <>{a.parts.get(full.part)!.name} is full: {full.what.toLowerCase()}. {lost > 0.01 ? `${pct(lost)} of requests get nothing.` : 'Requests are starting to wait.'}</> : ok ? <>{(run.okRate * 100).toFixed(1)}% work, and 95 in 100 finish within {near(run.p95, s.slo.p95)}. It costs {usd(a.tech)} a month.</> : <>It is too slow now: {near(run.p95, s.slo.p95)} for the slowest 1 in 20.</>}</p>
        <a className="button main" href={href('lab', id)}>Open the lab</a></div></div>
    </section>
    <section className="band field"><div className="gap big"><div className="head"><h2>Choose your line of work</h2><p>Each one has its own systems, its own rules and its own worst case.</p></div>
      <ul className="sectors">{sectors.map((x) => <li key={x}><a href={href('scenarios', slug(x))}><b>{x}</b><span>{scenarios.filter((y) => y.sector === x).length}</span></a></li>)}</ul></div></section>
    <section className="band"><div className="gap big"><div className="head"><h2>Or choose a skill to practise</h2><p>These open in the middle of a problem.</p></div>
      <div className="skills">{disciplines.map((d) => <section key={d}><h3><a href={href('scenarios', slug(d))}>{d}</a></h3><ul>{scenarios.filter((x) => x.sector === d).map((x) => <li key={x.id}><a href={href('scenario', x.id)}>{x.title}</a></li>)}</ul></section>)}</div></div></section>
    <Five id={id} />
    <Route />
    <section className="band"><div className="doors">
      <section><h2>Bring your own</h2><p>Describe an app in your own words, drop in a brief or a whole repository, or draw it. It becomes a working system with a map, a bill and a list of risks. Your files never leave this page.</p><a className="button" href={href('studio')}>Open the studio</a></section>
      <section><h2>Be on call</h2><p>{drills.length} calls when something is wrong and the clock is running. Look at the real run, name the cause and choose one change.</p><a className="button" href={href('oncall')}>Take a shift</a></section>
      <section><h2>Touch the ideas</h2><p>{concepts.length} ideas in plain words, most with something to move: search, limits, loops, keys, judges, hidden orders.</p><a className="button" href={href('ideas')}>Open the ideas</a></section>
      <section><h2>Run a whole portfolio</h2><p>Give business units their own systems and budgets. See who pays, what they share and which limit they fight over.</p><a className="button" href={href('portfolio')}>Open the portfolio</a></section></div></section>
  </>
}
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
function Five({ id }: { id: string }) {
  const target = useStore((s) => s.target), area = useStore((s) => s.area), base = useStore((s) => s.base), s = scenarioById.get(id)!, p = patternById.get(s.pattern)!
  const rows = useMemo(() => across(s, p, newDesign(s, p, target, area, base, true)).map((x) => ({ ...x, a: assess(s, p, x.design) })), [s, p, target, area, base])
  const low = [...rows].sort((x, y) => x.a.tech - y.a.tech)[0]!, high = [...rows].sort((x, y) => y.a.tech - x.a.tech)[0]!
  return <section className="band night"><div className="pair"><div className="gap"><h2>One system, five platforms</h2><p className="lead">{s.title} costs {usd(low.a.tech)} a month on {TARGETS[low.target]} and {usd(high.a.tech)} on {TARGETS[high.target]}. Same load, same goal.</p><p className="soft">The cheapest is often the one you have to run yourself. The studio shows you both sides: the bill, the first thing to break, and who gets the call at night.</p></div>
    <Rows label={`Monthly cost of ${s.title} by platform`} show={usd} tone="var(--knowledge)" items={rows.map((x) => ({ name: <button type="button" className="plain" onClick={() => choosePlatform(x.target)}>{TARGETS[x.target]}</button>, value: x.a.tech, on: x.target === target, note: x.a.firstToBreak ? `${x.a.parts.get(x.a.firstToBreak)!.name} runs out first, at ${fmt(x.a.breaksAt)}×` : undefined }))} /></div></section>
}
const KIND: Record<Step['kind'], string> = { story: 'Story', lab: 'Lab', concept: 'Idea', drill: 'On call', idea: 'Trade-off', scenario: 'Scenario', studio: 'Your own' }, STUDIO: Record<string, string> = { describe: 'Start from your brief', code: 'Start from your code', draw: 'Start from a drawing', estimate: 'Practise an interview' }
export const stepLink = (x: Step) => (x.kind === 'story' ? href('story', x.id) : x.kind === 'lab' ? href('lab', x.id, x.part) : x.kind === 'concept' ? href('ideas', x.id) : x.kind === 'drill' ? href('oncall', x.id) : x.kind === 'idea' ? href('library', 'choices', x.id) : x.kind === 'studio' ? href('studio', x.id) : href('scenario', x.id))
export const stepName = (x: Step) => (x.kind === 'drill' ? drills.find((d) => d.id === x.id)?.title : x.kind === 'concept' ? LABNAME[x.id] : x.kind === 'idea' ? 'An agent or a fixed flow' : x.kind === 'studio' ? STUDIO[x.id] : scenarioById.get(x.id)?.title) ?? x.id
const LABNAME: Record<string, string> = { context: 'What fits in one prompt', search: 'By word and by meaning', chunks: 'Cutting up a document', steps: 'How mistakes add up', injection: 'Hidden orders', review: 'The review desk', twice: 'Paid twice', queue: 'Too busy', rate: 'The vendor’s limit', storm: 'A retry storm', stream: 'The first word', gpu: 'Rent or own', prefix: 'The unchanging start', cache: 'Nearly the same question', router: 'The easy half', sample: 'Luck or better?', judge: 'Who judges the judge', drift: 'A slow slide', guard: 'A 99% filter', permission: 'Who may see what',
  narrow: 'The next narrow place', reserve: 'Room of your own', consent: 'Ask every time?', hops: 'A key that shrinks', ticket: 'The ticket, not the luggage', share: 'One limit, eight teams', allowance: 'An allowance for mistakes', alarms: 'One alarm or fifty', dial: 'One dial, four promises', needai: 'Does this step need AI?' }
export const ideaName = (id: string) => LABNAME[id] ?? id
function Route() {
  const path = useStore((s) => s.path), [who, setWho] = useState<string>(path?.who ?? 'architect'), [knows, setKnows] = useState<string>(path?.knows ?? 'some'), [wants, setWants] = useState<string>(path?.wants ?? 'hold')
  const steps = plan(who, knows, wants), done = path && path.who === who && path.knows === knows && path.wants === wants ? path.done : []
  const set = (w: string, k: string, t: string) => { setWho(w); setKnows(k); setWants(t); store.set({ path: { who: w, knows: k, wants: t, done: [] } }) }
  return <section className="band tint"><div className="gap big"><div className="head"><h2>Plan your route</h2><p>Three questions, and you get a way through. {steps.reduce((n, x) => n + x.minutes, 0)} minutes in all.</p></div>
    <div className="quiz"><Pick label="Who are you?" value={who} options={WHO.map((x) => [x.id, x.name] as [string, string])} onChange={(v) => set(v, knows, wants)} /><Choice label="How much have you done?" value={knows} options={KNOWS.map((x) => [x.id, x.name] as [string, string])} onChange={(v) => set(who, v, wants)} /><Pick label="What do you want?" value={wants} options={WANTS.map((x) => [x.id, x.name] as [string, string])} onChange={(v) => set(who, knows, v)} /></div>
    <ol className="route">{steps.map((x) => { const key = `${x.kind}:${x.id}:${x.part ?? ''}`; return <li key={key} className={done.includes(key) ? 'done' : ''}><a href={stepLink(x)} onClick={() => store.set({ path: { who, knows, wants, done: [...new Set([...done, key])] } })}><small>{KIND[x.kind]}, {x.minutes} minutes</small><b>{stepName(x)}</b><span>{x.why}</span></a></li> })}</ol></div></section>
}
