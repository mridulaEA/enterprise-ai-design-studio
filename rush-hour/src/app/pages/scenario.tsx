import { useEffect, useMemo, useState } from 'react'
import { ROLES, type Role } from '../../engine/board.ts'
import { TARGETS } from '../../engine/exports.ts'
import { evalPlan } from '../../library/evalplan.ts'
import { AUTONOMY, riskTier } from '../../engine/governance.ts'
import { across } from '../../engine/fixes.ts'
import { assess, fmt, newDesign, secs, usd } from '../../engine/model.ts'
import type { Target } from '../../engine/types.ts'
import { scenarios } from '../../library/scenarios.ts'
import { storyFor } from '../../library/story.ts'
import { LineList, loads, TransitMap } from '../map.tsx'
import { href, go } from '../route.ts'
import { choosePlatform, patternOf, scenarioOf, slotOf, useStore } from '../store.ts'
import { Fact, Pick, Platform, Status, Table } from '../ui.tsx'
import { useChallenges, useLab } from '../lab/use.ts'

const DATA: Record<string, string> = { public: 'public', internal: 'internal', personal: 'personal', health: 'health', payment: 'payment', secret: 'confidential', children: 'about children', biometric: 'biometric' }
export function ScenarioPage({ id }: { id: string }) {
  const s = scenarioOf(id)!, p = patternOf(s), target = useStore((x) => x.target), area = useStore((x) => x.area), base = useStore((x) => x.base), list = useStore((x) => x.list)
  const five = useMemo(() => across(s, p, newDesign(s, p, target, area, base, true)).map((x) => ({ ...x, a: assess(s, p, x.design) })), [s, p, target, area, base])
  const a = five.find((x) => x.target === target)!.a, tier = riskTier(s, p), slot = useStore(() => slotOf(id))
  const challenges = useChallenges(s, p, target, area, base)
  const near = scenarios.filter((x) => x.id !== id && (x.sector === s.sector || x.pattern === s.pattern)).sort((x, y) => Number(y.sector === s.sector) - Number(x.sector === s.sector)).slice(0, 8)
  return <>
    <header className="band slim"><div className="split"><div className="gap"><p className="soft"><a href={href('scenarios', s.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}>{s.sector}</a></p><h1>{s.title}</h1><p className="lead">{s.line}</p>
      <div className="row"><a className="button main" href={href('story', id)}>Build it step by step</a><a className="button" href={href('lab', id)}>Open the lab</a></div></div>
      <div className="worst"><h2>The worst that could happen</h2><p>{s.worst}</p>{s.opening && <p><Status is="severe">Right now</Status> {s.opening.why}</p>}</div></div></header>
    <section className="band flush"><div className="gap"><Platform target={target} area={area} base={base} onChange={choosePlatform} />
      {list ? <LineList pattern={p} scenario={s} a={a} load={loads(p, a)} /> : <div className="scroll mapbox"><TransitMap pattern={p} scenario={s} a={a} load={loads(p, a)} products onPick={() => go('lab', id)} /></div>}
      <p className="soft">{p.about}</p></div></section>
    <section className="band tint"><dl className="facts wide"><Fact name="Who uses it">{s.who}</Fact><Fact name="How often">{fmt(a.work.perDay)}<small>times a day, {fmt(a.peakRps)} a second at the busiest</small></Fact><Fact name="The goal">{s.slo.ok}%<small>within {secs(s.slo.p95)}</small></Fact><Fact name="Systems it touches">{s.systems.join(', ') || 'None'}</Fact><Fact name="Data">{(() => { const d = s.data.map((x) => DATA[x]).join(', '); return d.charAt(0).toUpperCase() + d.slice(1) })()}</Fact><Fact name="What it may do">{AUTONOMY[s.autonomy]}</Fact><Fact name="EU AI Act">{tier.name}</Fact><Fact name="Rules to check">{s.rules.join('; ')}</Fact></dl></section>
    <section className="band"><div className="gap big"><div className="head"><h2>What each platform would mean</h2></div>
      <Table label="This scenario on five platforms" head={['Platform', 'Technology, a month', 'Each request', 'Runs out first', 'At', 'Main model']} rows={five.map((x) => [<button key="t" type="button" className="plain" aria-pressed={x.target === target} onClick={() => choosePlatform(x.target as Target)}>{TARGETS[x.target]}</button>, usd(x.a.tech), usd(x.a.each), x.a.firstToBreak ? x.a.parts.get(x.a.firstToBreak)!.name : 'Nothing', Number.isFinite(x.a.breaksAt) ? `${fmt(x.a.breaksAt)}×` : 'Never', [...x.a.parts.values()].find((q) => q.spec.model === 'main')?.product.name ?? 'None'])} /></div></section>
    <section className="band tint"><Views id={id} /></section>
    <section className="band"><div className="pair"><div className="gap"><h2>What it has to prove</h2><ul className="plainlist">{evalPlan(s).map((g) => <li key={g.what}><b>{g.what}</b><small>{g.target}%, {g.by === 'code' ? 'checked by code' : g.by === 'people' ? 'marked by people' : 'marked by a judge model'}. It starts at {g.now}%.</small></li>)}</ul></div>
      <div className="gap"><h2>{challenges ? `${challenges.length} challenges` : 'Challenges'} in the lab</h2><ul className="plainlist">{challenges?.map((c) => <li key={c.id}><b>{c.title}</b>{slot.done.includes(c.id) && <Status is="good">Done</Status>}<small>{c.brief}</small></li>)}</ul><div className="row"><a className="button" href={href('lab', id, 'challenges')}>Start one</a></div></div></div></section>
    <section className="band tint"><div className="gap"><h2>Near this one</h2><ul className="near">{near.map((x) => <li key={x.id}><a href={href('scenario', x.id)}><b>{x.title}</b><small>{x.sector}</small></a></li>)}</ul></div></section>
  </>
}
/** The same facts, as each person on the board would read them. */
function Views({ id }: { id: string }) {
  const lab = useLab(id), [role, setRole] = useState<Role>('cio'), m = lab.board.members.find((x) => x.role === role)!
  return <div className="gap"><div className="head"><h2>See it as someone else</h2></div><Pick label="Read it as" value={role} options={(Object.entries(ROLES) as [Role, { name: string }][]).map(([k, v]) => [k, v.name] as [Role, string])} onChange={setRole} /><p className="lead">{ROLES[role].cares}</p><ul className="points">{m.points.map((x) => <li key={x.says} className={x.good ? 'good' : 'bad'}><p>{x.says}</p>{!x.good && x.fix && <a className="button small" href={href('lab', id, x.tab)}>{x.fix}</a>}</li>)}</ul></div>
}

const KIND = { start: 'The first version', break: 'It breaks', fix: 'The fix', know: 'Worth knowing', end: 'Ready' } as const
/** Long enough to read a step without hurrying. */
const pause = (text: string) => 2200 + text.split(/\s+/).length * 330
export function StoryPage({ id }: { id: string }) {
  const s = scenarioOf(id)!, p = patternOf(s), target = useStore((x) => x.target), area = useStore((x) => x.area), base = useStore((x) => x.base)
  const { steps, a } = useMemo(() => storyFor(s, p, target, area, base), [s, p, target, area, base])
  const [i, setI] = useState(0), [talk, setTalk] = useState(false), [play, setPlay] = useState(false), at = Math.min(i, steps.length - 1), step = steps[at]!, last = at === steps.length - 1
  const before = new Set(steps[at - 1]?.show), show = new Set(step.show), fresh = step.show.filter((x) => !before.has(x))
  const voice = typeof speechSynthesis !== 'undefined', move = (n: number) => { setPlay(false); setI(Math.min(steps.length - 1, Math.max(0, n))) }
  useEffect(() => { setI(0); setPlay(false) }, [id])
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,select,textarea')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { setPlay(false); setI((x) => Math.min(steps.length - 1, Math.max(0, x + (e.key === 'ArrowRight' ? 1 : -1)))) } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [steps.length])
  // Reads the step aloud, or waits long enough to read it, and then goes on by itself if it is playing.
  useEffect(() => {
    const text = `${step.title}. ${step.body}`, next = () => { if (play) { if (last) setPlay(false); else setI(at + 1) } }
    if (talk && voice) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.02; u.onend = next; speechSynthesis.speak(u); return () => { u.onend = null; speechSynthesis.cancel() } }
    if (!play) return
    const t = setTimeout(next, pause(text)); return () => clearTimeout(t)
  }, [talk, play, at, steps]) // eslint-disable-line
  return <><header className="band slim tellhead"><p><a href={href('scenario', id)}>{s.title}</a></p><div className="row tight"><label className="stepper"><span className="sr">Step</span><select value={at} onChange={(e) => move(Number(e.target.value))}>{steps.map((x, n) => <option key={n} value={n}>{n + 1}. {x.title}</option>)}</select></label><span className="soft">of {steps.length}</span></div></header>
    <progress className="thread" value={at + 1} max={steps.length} aria-label={`Step ${at + 1} of ${steps.length}`} />
    <div className="mapbox wide"><TransitMap pattern={p} scenario={s} a={a} show={show} focus={new Set(step.focus)} hurt={new Set(step.hurt)} products moving={false} label={`${step.title}: ${step.show.map((x) => a.parts.get(x)?.name).join(', ')}`} /></div>
    <section className="band tint tell"><div className="split"><div className="gap tight">{step.kind === 'know' ? <span className="status know">{KIND.know}</span> : <Status is={step.kind === 'break' ? 'severe' : 'good'}>{KIND[step.kind]}</Status>}<h1>{step.title}</h1><p className="lead" aria-live={play ? 'off' : 'polite'}>{step.body}</p></div>
      <div className="gap"><div className="row"><button type="button" className="quiet" disabled={at === 0} onClick={() => move(at - 1)}>Back</button>{last ? <a className="button main" href={href('lab', id)}>Open the lab</a> : <button type="button" className="main" onClick={() => move(at + 1)}>Next</button>}<button type="button" className="quiet" aria-pressed={play} onClick={() => { if (!play && last) setI(0); setPlay(!play) }}>{play ? 'Pause' : 'Play'}</button>{voice && <button type="button" className="quiet" aria-pressed={talk} onClick={() => setTalk(!talk)}>{talk ? 'Stop reading' : 'Read aloud'}</button>}</div>
        {step.kind === 'fix' && fresh.length > 0 && <div><h3>New on {TARGETS[target]}</h3><ul className="added">{fresh.map((f) => <li key={f}><b>{a.parts.get(f)?.name}</b><small>{a.parts.get(f)?.product.name}</small></li>)}</ul></div>}</div></div></section></>
}
