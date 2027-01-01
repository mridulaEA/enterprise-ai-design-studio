import { useState } from 'react'
import { fmt, pct, near, secs } from '../../engine/model.ts'
import { meets, type Trace } from '../../engine/simulate.ts'
import { Chart } from '../charts.tsx'
import { setSlot } from '../store.ts'
import { cx, Fact, Status, Table } from '../ui.tsx'
import { clock, FAULTS, Head } from './lab.tsx'
import type { Lab } from './use.ts'

const OUT: Record<Trace['outcome'], string> = { ok: 'Worked', late: 'Gave up waiting', failed: 'Failed', limited: 'Turned away' }
export function RunTab({ lab, at }: { lab: Lab; at: number | undefined }) {
  const { s, a, slot, id, run } = lab
  const [open, setOpen] = useState<number | null>(null)
  const ok = meets(run, s), name = (i: string) => a.parts.get(i)?.name ?? i
  const traces = [...run.traces].sort((x, y) => Number(x.outcome === 'ok') - Number(y.outcome === 'ok') || y.took - x.took).slice(0, 8)
  const trace = traces.find((t) => t.id === open) ?? traces[0]
  const busy = Object.entries(run.parts).filter(([, x]) => x.calls > 0).sort((x, y) => y[1].turnedAway + y[1].failed - x[1].turnedAway - x[1].failed || y[1].busy - x[1].busy)
  if(lab.stale)return <p role="status">Recalculating the run…</p>
  return <div className="gap big">
    <div className="split">
      <div className="gap"><Head title={!run.requests ? 'Untested' : ok ? 'It held' : 'It did not hold'}>{run.requests.toLocaleString('en-US')} requests over {secs(run.seconds)}, each one followed from start to finish{run.each > 1 ? `. Each stands for ${run.each} real ones` : ''}. Sample target {slot.requests.toLocaleString('en-US')} · seed {slot.seed}.</Head>
        <ol className="story">{run.story.map((x, i) => <li key={i}>{x}</li>)}</ol>
        <div className="row"><button type="button" className="quiet" onClick={() => setSlot(id, { seed: slot.seed + 1 })}>Run with other luck</button><button type="button" className="quiet" onClick={() => setSlot(id, { requests: slot.requests >= 6000 ? 900 : 6000 })}>{slot.requests >= 6000 ? "Use standard run" : "Run for longer"}</button></div>
      </div>
      <dl className="facts">
        <Fact name="Worked" note={`The goal is ${s.slo.ok}%`}>{run.requests ? <Status is={run.okRate * 100 >= s.slo.ok - 0.1 ? 'good' : 'severe'}>{(run.okRate * 100).toFixed(2)}%</Status> : '—'}</Fact>
        <Fact name="95 in 100 within" note={`The goal is ${secs(s.slo.p95)}`}>{run.requests ? <Status is={run.p95 <= s.slo.p95 ? 'good' : 'severe'}>{near(run.p95, s.slo.p95)}</Status> : '—'}</Fact>
        <Fact name="Half within">{run.requests ? secs(run.p50) : '—'}</Fact><Fact name="Slowest 1 in 100">{run.requests ? secs(run.p99) : '—'}</Fact>
        <Fact name="Actions done twice"><Status is={run.duplicates ? 'severe' : 'good'}>{fmt(run.duplicates)}</Status></Fact><Fact name="Tries for each call">{run.attemptsPerCall.toFixed(2)}</Fact>
        {run.late > 0 && <Fact name="Gave up waiting">{fmt(run.late)}</Fact>}{run.limited > 0 && <Fact name="Turned away">{fmt(run.limited)}</Fact>}{run.failed > 0 && <Fact name="Failed">{fmt(run.failed)}</Fact>}{run.deferred > 0 && <Fact name="Finished later">{fmt(run.deferred)}</Fact>}
      </dl>
    </div>
    <div className="pair">
      <div><h3>Requests in each moment</h3><Chart label="Requests that worked and failed over the run" at={at} zones={run.faults.map((f) => ({ from: f.from * run.seconds, to: f.to * run.seconds, text: `${name(f.part)} ${FAULTS[f.kind]}` }))} x={{ show: (v) => clock(v, run.seconds), label: 'Time', min: 0, max: run.seconds }} y={{ show: fmt, label: 'Requests' }} series={[{ name: 'Worked', kind: 'area', tone: 'var(--request)', points: run.moments.map((m) => [m.t, m.ok]) }, { name: 'Did not work', kind: 'area', tone: 'var(--severe)', points: run.moments.map((m) => [m.t, m.bad]) }]} /></div>
      <div><h3>Time for the slowest 1 in 20</h3><Chart label="Ninety-fifth percentile time over the run" at={at} goal={{ at: s.slo.p95, text: `Goal: ${secs(s.slo.p95)}` }} x={{ show: (v) => clock(v, run.seconds), label: 'Time', min: 0, max: run.seconds }} y={{ show: secs, label: 'Seconds' }} series={[{ name: 'Slowest 1 in 20', kind: 'line', tone: 'var(--ink)', points: run.moments.filter((m) => m.ok > 0).map((m) => [m.t, m.p95]) }]} /></div>
    </div>
    <div className="gap"><Head title="Where the time went, in single requests">The worst requests come first. Each row is one call, in order.</Head>
      {trace && <div className="traces"><ul>{traces.map((t) => <li key={t.id}><button type="button" aria-pressed={t.id === trace.id} onClick={() => setOpen(t.id)}><b>{OUT[t.outcome]}</b><span>{secs(t.took)}</span></button></li>)}</ul>
        <ol className="spans" style={{ '--n': trace.spans.length } as never}>{[...trace.spans].sort((x, y) => x.at - y.at || y.took - x.took).slice(0, 32).map((x, i) => <li key={i} className={cx(!x.ok && 'bad')}><span>{name(x.part)}<small>{x.label}</small></span><i><em style={{ left: `${(x.at / trace.took) * 100}%`, width: `${Math.max(0.5, (x.wait / trace.took) * 100)}%` }} className="wait" /><em style={{ left: `${((x.at + x.wait) / trace.took) * 100}%`, width: `${Math.max(0.6, ((x.took - x.wait) / trace.took) * 100)}%` }} /></i><small>{x.note ?? (x.wait > 0.01 ? `${secs(x.took)}, ${secs(x.wait)} waiting` : secs(x.took))}</small></li>)}</ol></div>}
    </div>
    <div className="gap"><Head title="Every part in this run" />
      <Table wide label="Parts in this run" head={['Part', 'Calls', 'Tries', 'Failed', 'Turned away', 'Average wait', 'Longest line', 'How busy', 'Running']} rows={busy.map(([i, x]) => [name(i), fmt(x.calls), fmt(x.attempts), x.failed ? <strong key="f">{fmt(x.failed)}</strong> : '0', fmt(x.turnedAway), x.waitMean ? secs(x.waitMean) : 'None', fmt(x.queueMax), x.units ? pct(x.busy) : 'No limit', x.units ? fmt(x.units) : ''])} />
    </div>
  </div>
}
