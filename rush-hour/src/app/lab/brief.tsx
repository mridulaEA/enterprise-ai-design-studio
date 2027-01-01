import { useState } from 'react'
import { MET } from '../../engine/exports.ts'
import { answers, TOPICS, type Answer, type Met } from '../../engine/intake.ts'
import { Choice, cx, Status, type Service } from '../ui.tsx'
import { Head } from './lab.tsx'

export const answersFor = answers
const IS: Record<Met, Service> = { yes: 'good', part: 'busy', no: 'severe', ask: 'closed' }
/** What a document asked for, next to the part of the design that answers it. */
export function BriefTab({ list }: { list: Answer[] }) {
  const [show, setShow] = useState<'all' | 'open'>('all'), n = (m: Met) => list.filter((x) => x.met === m).length, open = list.filter((x) => x.met !== 'yes'), rows = show === 'all' ? list : open
  const say = (k: number, one: string, more: string) => (k ? [`${k} ${k === 1 ? one : more}`] : []), rest = [...say(n('part'), 'is only partly covered', 'are only partly covered'), ...say(n('no'), 'has no answer yet', 'have no answer yet'), ...say(n('ask'), 'is for a person to decide', 'are for a person to decide')]
  return <div className="gap big"><div className="row between"><Head title={`The design answers ${n('yes')} of ${list.length} requirements`}>{rest.length ? `${rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}` : rest[0]}. ` : ''}Change the design and these answers change with it. Each one is a claim to check, not proof.</Head><Choice label="Show" hide value={show} options={[['all', `All (${list.length})`], ['open', `Open (${open.length})`]] as const} onChange={setShow} /></div>
    <ol className="trace">{rows.map((x, i) => <li key={`${x.ask.id}${i}`} className={cx(x.met)}><b>{x.ask.id}</b><div><p>{x.ask.text}</p><small>Page {x.ask.page} · {TOPICS[x.ask.topic]}{x.ask.must ? '' : ' · a wish'}</small></div><div><Status is={IS[x.met]}>{MET[x.met]}</Status><p>{x.by}</p></div></li>)}</ol>
    {!rows.length && <p className="lead">Nothing is open.</p>}</div>
}
