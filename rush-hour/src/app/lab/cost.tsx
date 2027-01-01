import { useMemo, useState } from 'react'
import { findSavings, type Judged, type Saving } from '../../engine/fixes.ts'
import { breakEven, daily, forecast } from '../../engine/finance.ts'
import { fmt, pct, secs, unitsOf, usd } from '../../engine/model.ts'
import type { Design } from '../../engine/types.ts'
import { Chart, Rows } from '../charts.tsx'
import { Fact, Progress, Slide, Table, useSearch } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

interface Found { taken: Saving[]; left: Saving[]; design: Design; before: Judged; after: Judged }
export function CostTab({ lab }: { lab: Lab }) {
  const { a, s, p, design, slot, change } = lab
  const save = useSearch<{ done: number; of: number }, Found>(lab.runKey)
  const [growth, setGrowth] = useState(0.06), [open, setOpen] = useState<string | null>(null), [shock, setShock] = useState(false)
  const parts = [...a.byPart].filter(([, v]) => v > 0.005).sort((x, y) => y[1] - x[1]), name = (i: string) => a.parts.get(i)?.name ?? i
  const tech = parts.filter(([i]) => a.parts.get(i)!.kind !== 'approval')
  const future = useMemo(() => forecast(s, p, design, { growth }), [s, p, design, growth])
  const days = useMemo(() => daily(a, shock ? { shock: { day: 19, times: 2.6, why: 'A loop was left running for two days' } } : {}), [a, shock])
  const full = future.find((f) => f.over), odd = days.filter((d) => d.odd)
  const shown = open ?? tech[0]?.[0], lines = a.bill.filter((b) => b.part === shown)
  return <div className="gap big">
    <div className="split">
      <Head title={`${usd(a.tech)} a month, ${usd(a.each)} for each request`}>{tech[0] ? `${name(tech[0][0])} is ${pct(tech[0][1] / Math.max(1e-9, a.tech))} of it.` : ''} {a.people > 0 ? `People who review cost ${usd(a.people)} on top.` : ''} {design.area === 'eu' && a.bill.some((b) => b.usOnly) ? 'Where a vendor lists no European price, the American one is used.' : ''}</Head>
      <dl className="facts two"><Fact name="Models">{pct(a.modelShare)}<small>of the technology bill</small></Fact><Fact name="Each thousand requests">{usd(a.each * 1000)}</Fact><Fact name="A year at this load">{usd(a.tech * 12)}</Fact><Fact name="From vendor price lists">{pct(a.bill.filter((b) => b.basis === 'vendor' && a.parts.get(b.part)!.kind !== 'approval').reduce((n, b) => n + b.usd, 0) / Math.max(1e-9, a.tech))}<small>the rest we assumed</small></Fact></dl>
    </div>
    <div className="pair">
      <div className="gap"><h3>Where it goes</h3><Rows label="Cost of each part, a month" show={usd} items={tech.slice(0, 11).map(([i, v]) => ({ name: <button type="button" className="plain" aria-pressed={i === shown} onClick={() => setOpen(i)}>{name(i)}</button>, value: v, on: i === shown }))} /></div>
      <div className="gap"><h3>How {shown ? name(shown) : 'it'} was worked out</h3><p className="soft">{shown && a.parts.get(shown)?.product.name}</p>
        <ul className="workings">{lines.map((b, i) => <li key={i}><div className="row between"><b>{b.what}</b><b>{usd(b.usd)}</b></div><p>{b.how}, at {usd(b.price)} per {b.unit}</p><small>{b.basis === 'vendor' ? b.source ? <a href={b.source} target="_blank" rel="noreferrer">Vendor price list</a> : 'Vendor price list' : 'Our assumption. Put your own price in before you rely on it.'}</small></li>)}</ul>
        {shown && a.parts.get(shown)?.kind === 'identity' && lines.some((b) => b.usd > 100) && <p className="note">If people already sign in to your website or app, use that sign-in here. Choose it on the map, and this line goes away.</p>}</div>
    </div>
    <div className="gap"><Head title="Find savings that hurt nothing">Takes the largest saving first. Each one must keep the goal, every passing test and every safeguard, or it is turned down.</Head>
      {save.busy ? <Progress done={save.done} of={save.of} text={`Testing saving ${save.done} of ${save.of}`} /> : <div className="row"><button type="button" className="main" onClick={() => save.start(findSavings(s, p, design, { shape: slot.shape, seed: slot.seed, requests: slot.requests }))}>Look for savings</button></div>}
      {save.result && !save.busy && <><p className="lead">{save.result.taken.length ? <>From {usd(save.result.before.cost)} down to <strong>{usd(save.result.after.cost)}</strong> a month. Speed: {secs(save.result.after.run.p95)}.</> : 'Nothing can be saved here without losing something. Raise the test scores first, and savings become possible.'}</p>
        <div className="pair"><div><h3>Safe to take</h3><ul className="savings">{save.result.taken.map((x) => <li key={x.fix.id}><div className="row between"><b>{x.fix.title}</b><b>{usd(-x.costChange)}</b></div><small>{x.fix.price}</small></li>)}{!save.result.taken.length && <li>None</li>}</ul>{save.result.taken.length > 0 && <button type="button" className="main" onClick={() => { const d = save.result!.design; change(() => d); save.clear() }}>Take these savings</button>}</div>
          <div><h3>Turned down</h3><ul className="savings">{save.result.left.map((x) => <li key={x.fix.id}><div className="row between"><b>{x.fix.title}</b><b className="soft">{usd(Math.max(0, -x.costChange))}</b></div><small>{x.reason}</small></li>)}{!save.result.left.length && <li>None</li>}</ul></div></div></>}
    </div>
    <div className="pair">
      <div className="gap"><Head title="The bill as you grow">{full ? `In month ${full.month}, at ${fmt(full.load)}× today, something runs out.` : 'Everything still fits at the end of this line.'} Prices are assumed to fall 2% a month.</Head><Slide label="Growth each month" value={growth} min={0} max={0.3} step={0.01} onChange={setGrowth} show={pct(growth)} />
        <Chart label="Forecast of the monthly bill" x={{ show: (v) => `Month ${v}`, label: 'Month', min: 1, max: 18 }} y={{ show: usd, label: 'Dollars a month' }} zones={full ? [{ from: full.month, to: 18, text: 'Over a limit' }] : undefined} series={[{ name: 'Technology', kind: 'area', tone: 'var(--request)', points: future.map((f) => [f.month, f.tech]) }]} /></div>
      <div className="gap"><Head title="A month of daily spend">A made-up month with a normal rhythm. {odd.length ? `Day ${odd.map((d) => d.day).join(' and ')} do not belong. ${days.find((d) => d.why)?.why ?? ''}.` : 'Nothing odd in it.'}</Head><div className="row"><button type="button" className="quiet" aria-pressed={shock} onClick={() => setShock(!shock)}>{shock ? 'Remove the accident' : 'Add an accident'}</button></div>
        <Chart label="Spend each day" x={{ show: (v) => `Day ${v}`, label: 'Day', min: 0.5, max: 30.5 }} y={{ show: usd, label: 'Dollars' }} series={[{ name: 'A normal day', kind: 'bars', tone: 'var(--request)', points: days.filter((d) => !d.odd).map((d) => [d.day, d.usd]) }, ...(odd.length ? [{ name: 'Does not belong', kind: 'bars' as const, tone: 'var(--severe)', points: odd.map((d) => [d.day, d.usd] as [number, number]) }] : [])]} /></div>
    </div>
    <Reserved lab={lab} />
    <div className="note"><h3>Before you promise a year</h3><p>A discount of 28% is only worth it for something that runs more than {pct(breakEven(0.28))} of the time. Look at the quietest hour of your week, and promise no more than that.</p></div>
    <details><summary>The whole bill, line by line</summary><Table wide label="The whole bill" head={['Part', 'Product', 'What', 'How it was worked out', 'Price', 'A month']} rows={a.bill.filter((b) => b.usd > 0).sort((x, y) => y.usd - x.usd).map((b) => [name(b.part), a.parts.get(b.part)!.product.name, b.what, b.how, `${usd(b.price)} per ${b.unit}`, usd(b.usd)])} /></details>
  </div>
}

/** Room at the model that is yours alone. It is drawn as the day it has to serve, because that decides whether it pays. */
function Reserved({ lab }: { lab: Lab }) {
  const { a, design: { knobs: k }, knob } = lab, part = [...a.parts.values()].find((x) => x.kind === 'model' && (!x.spec.model || x.spec.model === 'main') && x.product.model?.reserve), b = part?.booked
  if (!part) return null
  const peak = a.work.peak, curve = Array.from({ length: 49 }, (_, i): [number, number] => { const h = i / 2, far = Math.min(1, Math.abs(h - 13) / 12); return [h, (1 - far) ** Math.max(0.05, peak - 1)] })
  return <div className="pair">
    <div className="gap"><Head title="Capacity of your own">You can buy room at {part.product.name} in advance. Nobody else can use it, and you pay for every hour, busy or not. It buys certainty first. It saves money only when it is busy nearly all day and night.</Head>
      <Slide label="Keep this much" value={k.reserve} min={0} max={1.2} step={0.05} onChange={(reserve) => knob({ reserve }, 'reserve')} show={k.reserve ? `${pct(k.reserve)} of today’s busiest minute` : 'Nothing'} />
      {b ? <><dl className="facts two"><Fact name="You would order">{unitsOf(b.units, b.unit)}</Fact><Fact name="Each month">{usd(b.usd)}<small>{usd(b.instead)} by the token for the same work</small></Fact><Fact name="It carries">{pct(b.carries)}<small>of the month’s work</small></Fact><Fact name="It is busy">{pct(b.busy)}<small>of the hours you pay for</small></Fact></dl>
        <p>{b.level > k.reserve * 1.15 + 0.01 ? `That is the smallest order, and it is more than you asked for. ` : ''}{b.usd <= b.instead ? 'At this load it costs less than paying by the token.' : `To cost no more than paying by the token, it has to be busy ${b.even > 1 ? 'more than all day, every day, so month by month it never does' : `${pct(b.even)} of all hours`}. With ${b.longer}, ${b.evenLong > 1 ? 'it still never does' : `${pct(b.evenLong)}`}.`} {k.spill ? 'When it is full, the rest pays by the token.' : k.spare ? 'When it is full, the rest goes to the second vendor.' : k.routes > 1 ? 'When it is full, the rest goes to the second route.' : 'When it is full, the rest is turned away. Work never comes evenly, so leave plenty of room.'} {b.basis === 'vendor' ? b.source ? <a href={b.source} target="_blank" rel="noreferrer">Vendor price list</a> : '' : 'The vendor does not list this price, so it is our assumption.'}</p></> : <p className="soft">Move the slider to see what you would order, and how much of it would stand idle.</p>}</div>
    {b && <Chart label="A day of model calls, and the part your own capacity carries" height={230} x={{ show: (v) => `${Math.round(v)}:00`, label: 'Hour', min: 0, max: 24 }} y={{ show: pct, label: 'Of the busiest minute', min: 0, max: Math.max(1.05, Math.min(1.5, b.level * 1.1)) }} goal={{ at: Math.min(1.45, b.level), text: 'Your own capacity' }} series={[{ name: 'Model calls', kind: 'area', tone: 'var(--request)', points: curve }]} />}
  </div>
}
