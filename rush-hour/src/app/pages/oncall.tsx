import { useEffect, useMemo, useState } from 'react'
import { attack } from '../../engine/governance.ts'
import { candidates } from '../../engine/fixes.ts'
import { assess, fmt, newDesign, pct, near, secs } from '../../engine/model.ts'
import { meets, simulate } from '../../engine/simulate.ts'
import type { Design } from '../../engine/types.ts'
import { drills, type Drill } from '../../library/drills.ts'
import { patternById } from '../../library/patterns.ts'
import { scenarioById } from '../../library/scenarios.ts'
import { Chart } from '../charts.tsx'
import { clock } from '../lab/lab.tsx'
import { LineList, TransitMap } from '../map.tsx'
import { href } from '../route.ts'
import { store, useStore } from '../store.ts'
import { Fact, Status } from '../ui.tsx'

export function OnCall({ id }: { id: string }) {
  const d = drills.find((x) => x.id === id), best = useStore((s) => s.drills)
  if (d) return <Shift key={d.id} d={d} />
  const done = drills.filter((x) => best[x.id] !== undefined)
  return <><header className="band slim"><h1>On call</h1><p className="lead">{drills.length} calls, each with one hidden cause. Looking costs time. So does guessing. {done.length > 0 && `You have worked ${done.length}, with an average of ${Math.round(done.reduce((n, x) => n + best[x.id]!, 0) / done.length)} points.`}</p></header>
    <section className="night departures"><div className="band slim"><ol>{drills.map((x) => <li key={x.id} className="calls"><a href={href('oncall', x.id)}><span className="first when">{x.clock}</span><span className="what"><b>{x.title}</b><small>{x.alert}</small></span><span className="where">{scenarioById.get(x.scenario)!.title}<small>{scenarioById.get(x.scenario)!.sector}</small></span><span className="state">{best[x.id] === undefined ? <Status is="severe">Ringing</Status> : <Status is="good">{best[x.id]} points</Status>}</span></a></li>)}</ol></div></section></>
}
/** Did the change really help? The run decides, except where the drill is about something a run cannot see. */
function outcome(d: Drill, design: Design, before: number) {
  const s = scenarioById.get(d.scenario)!, p = patternById.get(s.pattern)!, run = simulate(s, p, design, { shape: d.set.shape ?? 'steady', requests: 1500 }), a = assess(s, p, design)
  if (d.also === 'duplicates') return { run, fixed: run.duplicates === 0, says: run.duplicates ? `${run.duplicates} actions still happened twice.` : `No action happened twice. Before, ${before} did.` }
  if (d.also === 'loops') return { run, fixed: design.knobs.stepCap > 0 && design.knobs.stepCap < 60, says: design.knobs.stepCap > 0 && design.knobs.stepCap < 60 ? `No job can take more than ${design.knobs.stepCap} steps now.` : 'Jobs can still go on for ever.' }
  if (d.also === 'safeguard') { const t = attack(a).find((x) => x.id === 'hidden'); return { run, fixed: !!t && t.outcome !== 'through', says: t && t.outcome !== 'through' ? `A hidden order now gets through ${pct(t.gets)} of the time, and cannot do much when it does.` : 'The same email would work again tomorrow.' } }
  return { run, fixed: meets(run, s), says: `${(run.okRate * 100).toFixed(1)}% worked, and 95 in 100 within ${near(run.p95, s.slo.p95)}.` }
}
function Shift({ d }: { d: Drill }) {
  const s = scenarioById.get(d.scenario)!, p = patternById.get(s.pattern)!, list = useStore((x) => x.list)
  const design = useMemo<Design>(() => { const b = newDesign(s, p, d.target, 'us', 'aws', true); return { ...b, load: d.set.load ?? 1, knobs: { ...b.knobs, ...d.set.knobs }, faults: d.set.faults ?? [], removed: d.set.removed ?? [] } }, [d, s, p])
  const run = useMemo(() => simulate(s, p, design, { shape: d.set.shape ?? 'steady', requests: 1500 }), [s, p, design, d]), a = useMemo(() => assess(s, p, design), [s, p, design])
  const fixes = useMemo(() => { const all = candidates(s, p, design, a, run); return d.fixes.map((f) => all.find((x) => x.id === f)).filter((x) => !!x).sort((x, y) => x.title.localeCompare(y.title)) }, [s, p, design, a, run, d])
  const [spent, setSpent] = useState(0), [looked, setLooked] = useState<string[]>([]), [pick, setPick] = useState<string | undefined>(), [cause, setCause] = useState(''), [fix, setFix] = useState(''), [end, setEnd] = useState<ReturnType<typeof outcome> | null>(null)
  const look = (key: string, cost: number) => { if (end || looked.includes(key)) return; setLooked([...looked, key]); setSpent(spent + cost) }
  const causes = useMemo(() => [...d.causes].sort((x, y) => x.says.localeCompare(y.says)), [d]), right = d.causes.find((c) => c.right)!
  const score = end ? Math.max(0, (cause === right.id ? 45 : 0) + (end.fixed ? 40 : 0) + Math.max(0, 15 - Math.max(0, spent - d.par) * 1.5)) : 0
  useEffect(() => { if (end) store.set((x) => ({ drills: { ...x.drills, [d.id]: Math.max(x.drills[d.id] ?? 0, Math.round(score)) } })) }, [end]) // eslint-disable-line
  const stats = pick ? run.parts[pick] : undefined, bad = run.traces.filter((t) => t.outcome !== 'ok')[0] ?? [...run.traces].sort((x, y) => y.took - x.took)[0], name = (i: string) => a.parts.get(i)?.name ?? p.parts[i]?.name ?? i
  const [h, m] = d.clock.split(':').map(Number), mins = h! * 60 + m! + spent, now = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  const parts = { pattern: p, scenario: s, a, pick, onPick: (i: string) => { setPick(i); look(`part:${i}`, 2) } }
  return <><header className="band slim night alert"><div className="row between"><div><p className="soft"><a href={href('oncall')}>On call</a>, {s.title}</p><h1>{d.title}</h1><p className="lead">{d.alert}</p></div><output className="bigclock" aria-label={`The time is ${now}`}>{now}</output></div></header>
    <div className="band"><div className="gap big">
      <div className="pair"><div><h2>Requests</h2><Chart label="Requests in the last hour" x={{ show: (v) => clock(v, run.seconds), label: 'Time', min: 0, max: run.seconds }} y={{ show: fmt, label: 'Requests' }} series={[{ name: 'Worked', kind: 'area', tone: 'var(--request)', points: run.moments.map((x) => [x.t, x.ok]) }, { name: 'Did not work', kind: 'area', tone: 'var(--severe)', points: run.moments.map((x) => [x.t, x.bad]) }]} table={false} /></div>
        <dl className="facts"><Fact name="Worked">{(run.okRate * 100).toFixed(1)}%</Fact><Fact name="95 in 100 within" note={`usually ${secs(s.slo.p95)} or less`}>{near(run.p95, s.slo.p95)}</Fact><Fact name="Slowest 1 in 100">{secs(run.p99)}</Fact><Fact name="Load">{design.load > 1.05 ? `${fmt(design.load)}× normal` : 'Normal'}</Fact></dl></div>
      <div className="gap"><h2>Look around</h2><p>Each station costs two minutes. Each report costs three.</p>{list ? <LineList {...parts} /> : <div className="scroll mapbox"><TransitMap {...parts} run={run} moving={false} /></div>}
        {pick && stats && <div className="note" aria-live="polite"><h3>{name(pick)}</h3><dl className="facts wide"><Fact name="Calls">{fmt(stats.calls)}</Fact><Fact name="Failed">{fmt(stats.failed)}</Fact><Fact name="Turned work away">{fmt(stats.turnedAway)}</Fact>{stats.units > 0 && <><Fact name="Slots in use">{pct(stats.busy)}</Fact><Fact name="Longest line">{fmt(stats.queueMax)}</Fact></>}<Fact name="Each use normally takes">{secs((a.parts.get(pick)?.ms ?? 0) / 1000)}</Fact><Fact name="In this run">{secs((() => { const l = run.traces.flatMap((t) => t.spans.filter((x) => x.part === pick)); return l.length ? l.reduce((n, x) => n + x.took, 0) / l.length : 0 })())}</Fact></dl></div>}
        {pick && !stats && <p className="note">{name(pick)} is not part of the system any more.</p>}
        <div className="reports"><Report title="What changed lately" on={looked.includes('changes')} open={() => look('changes', 3)}><ul className="bullets">{d.changes.map((c) => <li key={c}>{c}</li>)}</ul></Report>
          <Report title="One bad request" on={looked.includes('trace')} open={() => look('trace', 3)}>{bad ? <ol className="bullets">{bad.spans.slice(-9).map((x, i) => <li key={i} className={x.ok ? '' : 'bad'}><b>{name(x.part)}</b> {x.label}: {secs(x.took)}{x.note ? `, ${x.note}` : ''}</li>)}</ol> : <p>None was kept.</p>}</Report>
          <Report title="Limits" on={looked.includes('limits')} open={() => look('limits', 3)}><ul className="bullets">{a.uses.slice(0, 5).map((u, i) => <li key={i}><b>{name(u.part)}</b> {u.what.toLowerCase()}: {pct(u.share)} of the limit</li>)}</ul></Report></div></div>
      {!end ? <form className="pair" onSubmit={(e) => { e.preventDefault(); const f = fixes.find((x) => x.id === fix); if (f && cause) setEnd(outcome(d, f.apply(design), run.duplicates)) }}><fieldset className="answers"><legend><h2>What is wrong?</h2></legend>{causes.map((c) => <label key={c.id}><input type="radio" name="cause" checked={cause === c.id} onChange={() => setCause(c.id)} /><span>{c.says}</span></label>)}</fieldset>
        <fieldset className="answers"><legend><h2>You may change one thing</h2></legend>{fixes.map((f) => <label key={f.id}><input type="radio" name="fix" checked={fix === f.id} onChange={() => setFix(f.id)} /><span>{f.title}<small>{f.does}</small></span></label>)}</fieldset><div className="row"><button type="submit" className="main" disabled={!cause || !fix}>Do it</button></div></form>
        : <div className="result gap" role="status"><h2>{Math.round(score)} points</h2><div className="pair"><div className="gap"><p><Status is={cause === right.id ? 'good' : 'severe'}>{cause === right.id ? 'Right cause' : 'Wrong cause'}</Status> {right.says}.</p><p><Status is={end.fixed ? 'good' : 'severe'}>{end.fixed ? 'It worked' : 'It did not help'}</Status> {end.says}</p><p>You took {spent} minutes to look around. {spent <= d.par ? 'That is quick.' : `${d.par} would have been enough.`}</p></div><div className="note"><h3>What to remember</h3><p>{d.lesson}</p></div></div><div className="row"><a className="button main" href={href('oncall', drills[(drills.indexOf(d) + 1) % drills.length]!.id)}>Next call</a><a className="button" href={href('lab', d.scenario)}>Open this system in the lab</a></div></div>}
    </div></div></>
}
const Report = ({ title, on, open, children }: { title: string; on: boolean; open: () => void; children: React.ReactNode }) => <section><h3>{title}</h3>{on ? children : <button type="button" className="quiet" onClick={open}>Open it, 3 minutes</button>}</section>
