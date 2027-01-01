import { useEffect, useMemo, useState } from 'react'
import { TARGETS } from '../../engine/exports.ts'
import { fmt, near, pct, secs, unitsOf, usd } from '../../engine/model.ts'
import { meets } from '../../engine/simulate.ts'
import type { Fault, Shape } from '../../engine/types.ts'
import { canUndo, designCode, setSlot, startAgain, store, undo, useStore } from '../store.ts'
import { LineList, loads, TransitMap } from '../map.tsx'
import { geometry } from '../mapgeo.ts'
import { href, swap, useRoute } from '../route.ts'
import { Bar, Choice, Copy, cx, Fact, framed, Pick, Platform, Slide, Status, still, Switch, Tabs } from '../ui.tsx'
import { useChallenges, useLab, type Lab } from './use.ts'
import { RunTab } from './run.tsx'
import { LimitsTab } from './limits.tsx'
import { FixTab } from './fix.tsx'
import { CostTab } from './cost.tsx'
import { TestsTab } from './tests.tsx'
import { GovernTab } from './govern.tsx'
import { BoardTab } from './board.tsx'
import { CaseTab } from './case.tsx'
import { CompareTab } from './compare.tsx'
import { ExportTab } from './export.tsx'
import { ChallengesTab } from './challenges.tsx'
import { answersFor, BriefTab } from './brief.tsx'

export const SHAPES: [Shape, string][] = [['steady', 'Steady'], ['day', 'A whole day'], ['ramp', 'Slowly rising'], ['spike', 'Sudden rush'], ['bursty', 'In waves']]
export const FAULTS: Record<Fault['kind'], string> = { down: 'stopped', slow: 'slow', errors: 'returning errors', limit: 'on a cut allowance' }

export function LabPage({ id }: { id: string }) {
  const lab = useLab(id), { s, p, a, run, design, slot } = lab
  const { tab } = useRoute(), list = useStore((x) => x.list), asks = useStore((x) => x.mine[id]?.asks)
  const [pick, setPick] = useState<string | undefined>(), [at, setAt] = useState<number | null>(null)
  const moment = at === null ? undefined : run.moments[Math.min(at, run.moments.length - 1)]
  useEffect(() => { setPick(undefined); setAt(null) }, [id])
  useEffect(() => { if (at === null) return; if (at >= run.moments.length - 1) { const t = setTimeout(() => setAt(null), 900); return () => clearTimeout(t) } const t = setTimeout(() => setAt(at + 1), still() ? 60 : 170); return () => clearTimeout(t) }, [at, run])
  const load = useMemo(() => loads(p, a, moment, run), [p, a, moment, run])
  const challenges = useChallenges(s, p, design.target, design.area, design.base), passed = challenges?.filter((c) => slot.done.includes(c.id)).length
  const ok = meets(run, s), over = a.over.length, missing = lab.controls.filter((c) => c.state === 'out').length, no = lab.board.members.filter((m) => m.vote === 'no').length
  const answered = useMemo(() => (asks?.length ? answersFor(asks, a, run) : undefined), [asks, a, run])
  const tabs = [
    ...(answered ? [{ id: 'brief', name: 'The brief', mark: answered.filter((x) => x.met === 'no').length || undefined }] : []),
    { id: 'run', name: 'Run', mark: run.duplicates || !ok ? '!' : undefined }, { id: 'limits', name: 'Limits', mark: over || undefined }, { id: 'fix', name: 'Fix' }, { id: 'cost', name: 'Cost' }, { id: 'evals', name: 'Tests', mark: lab.evals.gate === 'blind' ? '?' : lab.evals.failing || undefined },
    { id: 'govern', name: 'Safeguards', mark: missing || undefined }, { id: 'board', name: 'Board', mark: no || undefined }, { id: 'case', name: 'Business case' }, { id: 'compare', name: 'Compare' }, { id: 'export', name: 'Take it away' }, { id: 'challenges', name: 'Challenges', mark: challenges ? `${passed}/${challenges.length}` : undefined },
  ]
  const now = tabs.some((t) => t.id === tab) ? tab : 'run'
  const map = { pattern: p, scenario: s, a, load, pick, onPick: (i: string) => setPick((x) => (x === i ? undefined : i)), run, busy: design.load, products: true }
  return <>
    <header className="band slim labhead">
      <div><p className="soft"><a href={href('scenario', id)}>{s.sector}</a></p><h1>{s.title}</h1></div>
      <Platform target={design.target} area={design.area} base={design.base} onChange={(t, r, b) => { lab.change((d) => ({ ...d, target: t, area: r, base: b, products: t===d.target && b===d.base ? d.products : {} })); store.set({ target: t, area: r, base: b }) }} />
    </header>
    <section className="stage" aria-label="The system">
      <div className="track">
        <div className="viewas"><Choice label="View" hide value={list ? 'list' : 'map'} options={[['map', 'Map'], ['list', 'List']] as const} onChange={(v) => store.set({ list: v === 'list' })} />{moment && <output className="clock">{clock(moment.t, run.seconds)}</output>}<div className="row tight tools"><button type="button" className="quiet" disabled={!canUndo(id)} onClick={() => undo(id)}>Undo</button><button type="button" className="quiet" onClick={() => startAgain(id)}>Start again</button>{id.startsWith('mine-') ? <button type="button" className="quiet" onClick={()=>{swap('lab',id,'export');document.getElementById('panel')?.scrollIntoView()}}>Share design file</button> : <Copy text={() => shareText(id)}>{framed ? 'Copy design code' : 'Copy link'}</Copy>}</div></div>
        {list ? <LineList {...map} /> : <div className="scroll mapbox"><TransitMap {...map} label={`Map of ${s.title} on ${TARGETS[design.target]}. Choose a station to inspect it.`} /></div>}
      </div>
      {pick && p.parts[pick] && <aside aria-label="The station you chose" className={geometry(p).at[pick]![0] > geometry(p).w * 0.6 ? 'left' : ''}><Station lab={lab} id={pick} close={() => setPick(undefined)} /></aside>}
    </section>
    <section className="console" aria-label="Controls">
      <div>
        <Slide label="Load" log min={0.1} max={100} value={design.load} onChange={(v) => lab.change((d) => ({ ...d, load: Math.abs(v - 1) < 0.04 ? 1 : v }), 'load')} show={`${fmt(design.load)}× today`} marks={[{ at: 1, text: 'Today' }, ...(Number.isFinite(a.breaksAt) ? [{ at: Math.min(100, a.breaksAt), text: 'Breaks', kind: 'severe' }] : [])]} note={`${fmt(a.work.perDay * design.load)} a day, ${fmt(a.peakRps)} a second at the busiest time`} />
        <Pick label="Traffic" value={slot.shape} options={SHAPES} onChange={(v) => setSlot(id, { shape: v })} />
        <button type="button" className="main go" onClick={() => { if (at === null) { swap('lab', id, 'run'); setAt(0) } else setAt(null) }}>{at === null ? 'Run' : 'Stop'}</button>
        <p className="verdict" aria-live="polite"><Status is={lab.stale ? 'good' : ok ? 'good' : 'severe'}>{lab.stale ? 'Working it out…' : !run.requests ? 'Untested' : ok ? 'Meets its goal' : 'Misses its goal'}</Status>{!lab.stale && run.requests>0 && <span>{(run.okRate * 100).toFixed(run.okRate > 0.999 && run.okRate < 1 ? 2 : 1)}% worked, 95 in 100 within {near(run.p95, s.slo.p95)}</span>}</p>
      </div>
      {(design.faults.length > 0 || design.removed.length > 0) && <ul className="chips">{design.faults.map((f, i) => <li key={`f${i}`}><button type="button" onClick={() => lab.change((d) => ({ ...d, faults: d.faults.filter((_, j) => j !== i) }))}>{a.parts.get(f.part)?.name ?? f.part} is {FAULTS[f.kind]}<span aria-label="Clear this fault">×</span></button></li>)}{design.removed.map((r) => <li key={r}><button type="button" onClick={() => lab.change((d) => ({ ...d, removed: d.removed.filter((x) => x !== r) }))}>{p.parts[r]?.name} is taken out<span aria-label="Put it back">×</span></button></li>)}</ul>}
    </section>
    {!lab.stale && <Scores lab={lab} />}
    <div className="tabbar"><Tabs label="Look at this design" tabs={tabs} now={now} onPick={(t) => swap('lab', id, t)} /></div>
    <div className="band panel" role="tabpanel" id="panel" aria-labelledby={`tab-${now}`} tabIndex={-1}>
      {lab.stale && ['board','challenges','govern'].includes(now) ? <p role="status">Recalculating evidence…</p> : now === 'run' ? <RunTab lab={lab} at={moment?.t} /> : now === 'brief' && answered ? <BriefTab list={answered} /> : now === 'limits' ? <LimitsTab lab={lab} onPick={setPick} /> : now === 'fix' ? <FixTab lab={lab} /> : now === 'cost' ? <CostTab lab={lab} /> : now === 'evals' ? <TestsTab lab={lab} /> : now === 'govern' ? <GovernTab lab={lab} /> : now === 'board' ? <BoardTab lab={lab} /> : now === 'case' ? <CaseTab lab={lab} /> : now === 'compare' ? <CompareTab lab={lab} /> : now === 'export' ? <ExportTab lab={lab} /> : challenges ? <ChallengesTab lab={lab} list={challenges} /> : <p role="status">Setting up the challenges…</p>}
    </div>
  </>
}
export const clock = (t: number, all: number) => (all > 5400 ? `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')} h` : all > 120 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t.toFixed(0)} s`)
function shareText(id: string): string {
  const hash = `#open--${designCode(id)}`
  // Inside a frame the address of the page is not the one people see, so it gives the code to paste under “Take it away”.
  return framed ? hash : `${location.href.split('#')[0]}${hash}`
}

/** The five questions, answered for the design as it stands. */
function Scores({ lab }: { lab: Lab }) {
  const { grades: g, id, a } = lab, open = (tab: string) => (e: React.MouseEvent) => { e.preventDefault(); swap('lab', id, tab); document.getElementById('panel')?.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }) }
  return <section className="scores" aria-label="How this design scores">
    <p className="total"><b>{g.total}<small> of 100</small></b><small>{lab.board.decision === 'approved' ? 'The board would say yes' : lab.board.decision === 'conditions' ? 'The board would say yes, with conditions' : 'The board would send it back'}</small></p>
    {g.list.map((x) => <a key={x.id} href={href('lab', id, x.tab)} onClick={open(x.tab)}><span>{x.name}</span><b>{x.score}</b><Bar part={x.score} of={100} kind={x.score >= 70 ? 'good' : x.score >= 45 ? 'busy' : 'severe'} /><small>{x.says}</small></a>)}
    <dl><Fact name="Technology, a month" note={`${usd(a.each)} each${a.people > 0 ? `, and ${usd(a.people)} for people who review` : ''}`}>{usd(a.tech)}</Fact></dl>
  </section>
}

const SPEAKS = { MCP: ' It speaks MCP, the common way for a model to find and use tools.', A2A: ' It speaks A2A, the common way for one agent to find another and hand it work.' } as const
const WINDOW = { from: 0.35, to: 0.55 }
function Station({ lab, id, close }: { lab: Lab; id: string; close: () => void }) {
  const { p, a, design, run, change } = lab, spec = p.parts[id]!, part = a.parts.get(id), stats = run.parts[id]
  const name = part?.name ?? spec.name
  if (!part) return <div className="gap station-card"><div className="row between"><h2>{name}</h2><button type="button" className="quiet" onClick={close}>Close</button></div><p>It has been taken out. {spec.without}</p><button type="button" className="main" onClick={() => change((d) => ({ ...d, removed: d.removed.filter((r) => r !== id) }))}>Put it back</button></div>
  const uses = a.uses.filter((u) => u.part === id), usd_ = a.byPart.get(id) ?? 0
  const fault = (kind: Fault['kind'], by?: number) => () => change((d) => ({ ...d, faults: d.faults.some((f) => f.part === id && f.kind === kind) ? d.faults.filter((f) => !(f.part === id && f.kind === kind)) : [...d.faults.filter((f) => f.part !== id), { part: id, kind, ...WINDOW, ...(by ? { by } : {}) }] }))
  const has = (kind: Fault['kind']) => design.faults.some((f) => f.part === id && f.kind === kind)
  const canBreak = spec.kind !== 'channel' && part.perRequest > 0
  return <div className="gap station-card">
    <div className="row between"><h2>{name}</h2><button type="button" className="quiet" onClick={close}>Close</button></div>
    <p>{spec.why}{spec.speaks ? SPEAKS[spec.speaks] : ''}</p>
    {part.options.length > 1 ? <Pick label="Product" value={part.product.id} options={part.options.map((o) => [o.id, `${o.name}${o.vendor && !o.name.includes(o.vendor) ? `, ${o.vendor}` : ''}`] as [string, string])} onChange={(v) => change((d) => ({ ...d, products: { ...d.products, [id]: v } }))} /> : <p className="soft">{part.product.name}</p>}
    <p className="soft">{part.product.blurb}</p>
    <dl className="facts two"><Fact name="Each use takes">{secs(part.ms / 1000)}</Fact><Fact name="Used">{part.perRequest >= 0.995 || part.perRequest === 0 ? `${fmt(part.perRequest)}×` : `1 in ${fmt(1 / part.perRequest)}`}<small>for each request</small></Fact><Fact name="Cost a month">{usd(usd_)}</Fact>{stats && stats.units > 0 && <Fact name="Running">{fmt(stats.units)}<small>{part.product.scale?.unit}s, {pct(stats.busy)} busy</small></Fact>}</dl>
    {part.booked && <p><strong>Of its own:</strong> {unitsOf(part.booked.units, part.booked.unit)}, which carry {pct(part.booked.carries)} of the work.</p>}
    {uses.map((u) => <div key={u.what} className="use"><span>{u.what}</span><b>{fmt(u.used)} of {fmt(u.limit)}</b><Bar part={u.share} kind={u.share > 1 ? 'severe' : u.share > 0.72 ? 'busy' : ''} /><small>{u.basis === 'vendor' && u.source ? <a href={u.source} target="_blank" rel="noreferrer">Vendor limit</a> : 'Our assumption'}{u.raised ? '. Already raised from the starting limit of ' + fmt(u.first) + '.' : '.'}</small></div>)}
    {stats && stats.calls > 0 && (stats.failed + stats.turnedAway > 0) && <p><strong>In the last run:</strong> {fmt(stats.failed)} calls failed{stats.turnedAway ? `, ${fmt(stats.turnedAway)} of them turned away at a limit` : ''}.</p>}
    {canBreak && <div><h3>Break it for a while</h3><div className="row tight breaks"><button type="button" className="quiet" aria-pressed={has('down')} onClick={fault('down')}>Stop it</button><button type="button" className="quiet" aria-pressed={has('slow')} onClick={fault('slow', 8)}>Slow it down</button><button type="button" className="quiet" aria-pressed={has('errors')} onClick={fault('errors', 0.35)}>Make it fail</button>{uses.some((u) => u.rejects) && <button type="button" className="quiet" aria-pressed={has('limit')} onClick={fault('limit', 4)}>Cut its limit</button>}</div></div>}
    {!spec.core && <Switch label="Part of the design" on onChange={() => change((d) => ({ ...d, removed: [...d.removed, id] }))} note={`Without it: ${spec.without.charAt(0).toLowerCase()}${spec.without.slice(1)}`} />}
    {canBreak && !['model', 'external', 'approval', 'app', 'worker'].includes(spec.kind) && <Switch label="Second live copy in another region" on={design.knobs.standby.includes(id)} onChange={(v) => change((d) => ({ ...d, knobs: { ...d.knobs, standby: v ? [...d.knobs.standby, id] : d.knobs.standby.filter((x) => x !== id) } }))} />}
  </div>
}
export const Head = ({ title, children, wide }: { title: string; children?: React.ReactNode; wide?: boolean }) => <div className={cx('head', wide && 'wide')}><h2>{title}</h2>{children && <p>{children}</p>}</div>
