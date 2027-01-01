import { useEffect, useState } from 'react'
import { priceBooks } from '../../catalog/prices.ts'
import { products } from '../../catalog/products.ts'
import { CONTROL_LIST } from '../../engine/governance.ts'
import { TARGETS } from '../../engine/exports.ts'
import { fmt, usd } from '../../engine/model.ts'
import type { Kind, Target } from '../../engine/types.ts'
import { tradeOffs } from '../../library/cards.ts'
import { kindWords } from '../../library/kinds.ts'
import { scenarioById } from '../../library/scenarios.ts'
import { href, swap } from '../route.ts'
import { Choice, cx, Pick, Table, Tabs } from '../ui.tsx'

const TABS = [{ id: 'choices', name: 'Hard choices' }, { id: 'prices', name: 'Products and prices' }, { id: 'frameworks', name: 'Safeguards' }, { id: 'method', name: 'How the numbers are made' }] as const
export function Library({ tab, at }: { tab: string; at: string }) {
  const now = TABS.some((t) => t.id === tab) ? tab : 'choices'
  return <><header className="band slim"><h1>Library</h1></header><div className="tabbar"><Tabs label="Library" tabs={TABS} now={now} onPick={(t) => swap('library', t)} /></div>
    <div className="band panel" role="tabpanel" id="panel" aria-labelledby={`tab-${now}`}>{now === 'choices' ? <Choices at={at} /> : now === 'prices' ? <Prices /> : now === 'frameworks' ? <Frameworks /> : <Method />}</div></>
}
function Choices({ at }: { at: string }) {
  useEffect(() => { if (at) document.getElementById(`choice-${at}`)?.scrollIntoView({ block: 'start' }) }, [at])
  return <div className="gap big"><div className="head"><h2>{tradeOffs.length} arguments you will have</h2><p>Each one has a question that settles it faster than another meeting.</p></div><div className="choices">{tradeOffs.map((t) => <article key={t.id} id={`choice-${t.id}`}><h3>{t.title}</h3><p className="lead">{t.asks}</p><div className="pair">{[t.one, t.other].map((s) => <section key={s.name}><h4>{s.name}</h4><p>{s.good}</p><p className="soft">{s.bad}</p><p><b>Pick it when:</b> {s.pick}</p></section>)}</div><p className="note"><span><b>What we would do.</b> {t.rule}</span></p><a href={href('lab', t.scenario)}>Try it in: {scenarioById.get(t.scenario)!.title}</a></article>)}</div></div>
}
const date = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
function Prices() {
  const [kind, setKind] = useState<Kind | 'all'>('model'), [target, setTarget] = useState<Target | 'all'>('all'), list = products.filter((p) => (kind === 'all' || p.kind === kind) && (target === 'all' || p.targets.includes(target)) && p.price.length)
  return <div className="gap big"><div className="head"><h2>{products.length} products, with prices and limits</h2><p>List prices before any discount, for the United States unless a European one is shown. Read from the vendors: {priceBooks.map((b) => `${b.vendor} on ${date(b.readOn)}`).join(', ')}. Check them again before you sign anything.</p></div>
    <div className="row"><Pick label="Kind" value={kind} options={[['all', 'All kinds'], ...(Object.entries(kindWords) as [Kind, { name: string }][]).filter(([k]) => products.some((p) => p.kind === k && p.price.length)).map(([k, w]) => [k, w.name] as [Kind, string])]} onChange={setKind} /><Choice label="Platform" value={target} options={[['all', 'All'], ...(Object.entries(TARGETS) as [Target, string][])]} onChange={setTarget} /></div>
    <ul className="products">{list.slice(0, 80).map((p) => <li key={p.id}><div><h3>{p.name}</h3><p className="soft">{p.blurb}</p><small>{kindWords[p.kind].name}{p.vendor ? `, ${p.vendor}` : ''}. {p.targets.map((t) => TARGETS[t]).join(', ')}.</small></div>
      <div><ul>{p.price.map((l) => <li key={l.what}><b>{l.what}</b> {usd(l.price.us)}{l.price.eu ? ` (Europe ${usd(l.price.eu)})` : ''} per {l.price.per}{l.free ? `, ${fmt(l.free)} free` : ''}<small>{l.price.source ? <a href={l.price.source} target="_blank" rel="noreferrer">Vendor price</a> : l.price.basis === 'vendor' ? 'Vendor price' : 'Our assumption'}</small></li>)}</ul></div>
      <div><ul>{p.model && Number.isFinite(p.model.tpm) && <li><b>Tokens a minute</b> {fmt(p.model.tpm)} to begin with<small>{p.model.limitSource ? <a href={p.model.limitSource} target="_blank" rel="noreferrer">Vendor limit</a> : 'Our assumption'}</small></li>}{p.caps?.map((c) => <li key={c.what}><b>{c.what}</b> {fmt(c.limit)} {c.unit}<small>{c.source ? <a href={c.source} target="_blank" rel="noreferrer">Vendor limit</a> : c.basis === 'vendor' ? 'Vendor limit' : 'Our assumption'}</small></li>)}{p.scale && <li><b>{p.scale.unit}s</b> up to {fmt(p.scale.max)}{p.scale.delayS ? `, ${fmt(p.scale.delayS)} seconds to start` : ''}<small>{p.scale.source ? <a href={p.scale.source} target="_blank" rel="noreferrer">Vendor limit</a> : 'Our assumption'}</small></li>}</ul></div></li>)}</ul></div>
}
function Frameworks() {
  const [by, setBy] = useState<'theme' | 'nist' | 'iso'>('theme'), groups = [...new Set(CONTROL_LIST.map((c) => c[by]))].sort()
  return <div className="gap big"><div className="head"><h2>{CONTROL_LIST.length} safeguards, and what each one answers</h2><p>One list of plain duties, mapped to the frameworks people will ask you about. The mapping is ours, made to help you find the right page. It is not legal advice and not an official crosswalk.</p></div><Choice label="Group by" value={by} options={[['theme', 'What it protects'], ['nist', 'NIST AI RMF'], ['iso', 'ISO/IEC 42001 Annex A']] as const} onChange={setBy} />
    {groups.map((g) => <section key={g} className="gap tight"><h3>{g}</h3><Table label={g} head={['Safeguard', 'Why', 'NIST AI RMF', 'ISO/IEC 42001', 'OWASP', 'EU AI Act and others']} rows={CONTROL_LIST.filter((c) => c[by] === g).map((c) => [c.title, c.why, c.nist, c.iso, c.owasp.join(', '), c.act ?? ''])} /></section>)}
    <div className="note"><h3>Names behind the codes</h3><p>LLM01 to LLM10 are from the OWASP Top 10 for LLM Applications (2025). ASI01 to ASI10 are from the OWASP Top 10 for Agentic Applications (2026). Articles without another name are from the EU AI Act.</p></div></div>
}
const METHOD: { title: string; body: string[]; formula?: string }[] = [
  { title: 'How busy each part gets', formula: 'busiest second = requests a day ÷ open hours ÷ 3,600 × rush', body: ['Every system has one written route: which part calls which, how often, and what waits for what. Everything else is worked out from it.', 'If only one request in five uses a tool, the tool sees a fifth of the traffic. If an agent takes four steps, the model sees four times as much.'] },
  { title: 'What runs out first', formula: 'servers in use = calls a second × seconds each ÷ how many one server can hold', body: ['Each part has limits: servers, tokens a minute, or requests a second. Demand is divided by the limit, and the largest share breaks first.', 'Real accounts raise their limits as they grow. We assume yours already fits today’s load, with a quarter to spare, and no more than that.', 'People who review are counted apart. Work piles up at their desk, but nobody is turned away.'] },
  { title: 'How long people wait', body: ['The quick estimate adds up each part’s own time and the wait in front of it, using the Erlang C formula.', 'The slowest 1 in 20 is estimated from how much each part’s time varies, with more spread for agents, because some jobs take more steps than others.'] },
  { title: 'The run', body: ['The run does not use those formulas. It makes single requests arrive at random moments and follows each one: it waits for a free place, uses it, may be turned away, may fail, may be tried again, and may be given up by a person who has waited too long.', 'Limits work like buckets that refill. New servers take time to start. A system that slows down can also carry less. Breakers open when half the recent calls fail.', 'The same settings and the same luck always give the same run, so you can compare two designs fairly. The estimate and the run are checked against each other in the tests.'] },
  { title: 'The bill', formula: 'cost = amount used × unit price, added up over every line of the vendor’s price list', body: ['Each line shows the amount, the price and where the price came from. Things you pay for by the hour are priced at their average size, not their largest.', 'Discounts are only applied when you choose them: 28% for a year’s promise, half price for the slow lane, a fifth off for ARM.'] },
  { title: 'Test scores', body: ['This is the part a simulator cannot know. Each scenario starts with made-up but realistic scores. Each choice then moves the share of mistakes by a rule of thumb: a stronger model cuts it by about a third, a smaller one raises it by half, a round of fixing causes cuts it by a quarter, and so on. Every move is shown beside the test.', 'The statistics on top are real. Each run draws cases with luck in them, and shows the Wilson interval around the score. Sample sizes use the standard formula for comparing two rates.'] },
  { title: 'Attacks', body: ['Each attack meets the design’s layers one after another, and each layer stops a share of what reaches it. The shares are our judgement, and they are shown so you can argue with them. Nothing is really attacked.'] },
  { title: 'The business case', body: ['It begins with what one good result is worth, and then takes most of it away: only part of the work moves over, it takes a year to get there, and only a quarter of saved time becomes money.', 'Then it allows every guess to be wrong, 1,500 times, and shows the spread. Put in your own numbers before you show it to anyone.'] },
]
function Method() {
  return <div className="gap big"><div className="head"><h2>How the numbers are made</h2><p>Nothing here is measured on a real system. It is a careful model, and this is what is inside it.</p></div><div className="method">{METHOD.map((m) => <section key={m.title} className={cx(m.formula && 'with')}><h3>{m.title}</h3>{m.formula && <code>{m.formula}</code>}{m.body.map((b) => <p key={b.slice(0, 20)}>{b}</p>)}</section>)}</div></div>
}
