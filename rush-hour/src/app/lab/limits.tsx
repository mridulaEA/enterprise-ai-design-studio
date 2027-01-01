import { findLimit, weakPoints, type Limit, type Weak } from '../../engine/fixes.ts'
import { fmt, pct, secs } from '../../engine/model.ts'
import { Chart } from '../charts.tsx'
import { Bar, Progress, Status, Table, useSearch } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

export function LimitsTab({ lab, onPick }: { lab: Lab; onPick: (id: string) => void }) {
  const { a, s, p, design, slot } = lab
  const limit = useSearch<{ done: number; of: number }, Limit>(lab.runKey), weak = useSearch<{ done: number; of: number }, Weak[]>(lab.runKey)
  const key = JSON.stringify([design, slot.shape]), first = a.firstToBreak ? a.parts.get(a.firstToBreak) : undefined, u = a.uses.find((x) => x.part === a.firstToBreak && x.breaksAt === a.breaksAt)
  const name = (i: string) => a.parts.get(i)?.name ?? i
  return <div className="gap big" key={key}>
    <div className="split">
      <Head title={first ? `${first.name} runs out first` : 'Nothing runs out here'}>{u ? <>At {fmt(a.breaksAt)} times today’s load: {u.what.toLowerCase()}. {u.how}. {u.basis === 'vendor' ? 'That limit belongs to the vendor, so more servers will not help.' : 'We have assumed this limit. Check yours.'}</> : 'No part of this design has a limit you could reach.'}</Head>
      {a.desk && <div className="note"><h3>The people who review</h3><p>{fmt(a.desk.need)} hours of reading arrive each day. Your team has {fmt(a.desk.have)}. {a.desk.backlog > 0 ? `The pile grows by ${fmt(a.desk.backlog)} hours every day.` : `They keep up until about ${fmt(a.desk.breaksAt)} times today’s load.`}</p></div>}
    </div>
    <Table label="Limits, tightest first" head={['Part', 'What runs out', 'In use', 'Of its limit', 'Runs out at', 'Can it go up?', 'Where it comes from']} rows={a.uses.slice(0, 16).map((x) => [<button type="button" key="n" className="plain" onClick={() => { onPick(x.part); scrollTo({ top: 120, behavior: 'smooth' }) }}>{name(x.part)}</button>, x.what, `${fmt(x.used)} of ${fmt(x.limit)}`, <span key="b" className="withbar"><Bar part={x.share} kind={x.share > 1 ? 'severe' : x.share > 0.72 ? 'busy' : ''} />{pct(x.share)}</span>, !Number.isFinite(x.breaksAt) ? 'Never' : x.breaksAt > 1000 ? 'Over 1,000×' : `${fmt(x.breaksAt)}×`, x.soft ? 'Hire, or send fewer' : x.raise?.length ? `To ${fmt(x.raise[0]!)}` : 'No', x.source ? <a key="s" href={x.source} target="_blank" rel="noreferrer">Vendor page</a> : x.basis === 'vendor' ? 'Vendor' : 'Our assumption'])} />
    <div className="pair">
      <div className="gap"><Head title="Find the real breaking point">The table is arithmetic. This runs the system again and again, at different loads, until it misses its goal.</Head>
        {limit.busy ? <Progress done={limit.done} of={limit.of} text={`Trying a load, ${limit.done} so far`} /> : <button type="button" className="main" onClick={() => limit.start(findLimit(s, p, design, { shape: slot.shape, seed: slot.seed, requests: slot.requests }))}>{limit.result ? 'Search again' : 'Search for it'}</button>}
        {limit.result && !limit.busy && <><p className="lead">{limit.result.fails === 'nothing' ? 'It held at a hundred times today’s load.' : limit.result.load === 0 ? 'It misses its goal even at a small part of today’s load.' : <>It holds up to <strong>{fmt(limit.result.load)}×</strong>. After that, {limit.result.fails === 'slow' ? 'it gets too slow' : 'requests start to fail'}.</>}</p>
          <Tried limit={limit.result} goal={s.slo.p95} /></>}
      </div>
      <div className="gap"><Head title="Find the weakest part">Takes each part away for a fifth of the run, one at a time, and counts who notices.</Head>
        {weak.busy ? <Progress done={weak.done} of={weak.of} text={`Stopping part ${weak.done} of ${weak.of}`} /> : <button type="button" className="main" onClick={() => weak.start(weakPoints(s, p, design, { shape: slot.shape, seed: slot.seed, requests: slot.requests }))}>{weak.result ? 'Try again' : 'Stop them one by one'}</button>}
        {weak.result && !weak.busy && <><p>{(() => { const n = weak.result.filter((x) => x.matters === 'stops').length; return n ? `${n} of ${weak.result.length} parts can stop the service on their own. ${n > 6 ? 'That is normal for a chain, and it is why short chains are safer.' : ''}` : 'No single part can stop the service.' })()}</p><ul className="weak">{weak.result.map((x) => <li key={x.part}><span>{x.name}</span><Status is={x.matters === 'stops' ? 'severe' : x.matters === 'hurts' ? 'busy' : 'good'}>{x.matters === 'stops' ? `${pct(x.lost)} lost` : x.matters === 'hurts' ? (x.lost > 0.005 ? `${pct(x.lost)} lost` : `Slow: ${secs(x.p95)}`) : 'Nobody notices'}</Status></li>)}</ul></>}
      </div>
    </div>
  </div>
}
/** Shows whichever of the two goals broke first: how many worked, or how long they took. */
function Tried({ limit, goal }: { limit: Limit; goal: number }) {
  const slow = limit.fails === 'slow', of = (t: Limit['tried'][number]): [number, number] => [t.load, slow ? t.p95 : t.okRate], top = Math.min(goal * 4, Math.max(goal * 1.5, ...limit.tried.map((t) => t.p95)))
  return <Chart height={200} label={slow ? 'How long 95 in 100 took at each load tried' : 'Share of requests that worked at each load tried'} x={{ log: true, show: (v) => `${fmt(v)}×`, label: 'Load' }} y={{ min: 0, max: slow ? top : 1, show: slow ? secs : pct, label: slow ? 'Time' : 'Worked' }} goal={slow ? { at: goal, text: `The goal: ${secs(goal)}` } : undefined}
    series={[{ name: slow ? '95 in 100 within' : 'Worked', kind: 'line', tone: 'var(--request)', points: limit.tried.map(of) }, { name: 'Met the goal', kind: 'dots', tone: 'var(--good)', points: limit.tried.filter((t) => t.ok).map(of) }, { name: 'Missed it', kind: 'dots', tone: 'var(--severe)', points: limit.tried.filter((t) => !t.ok).map(of) }]} />
}
