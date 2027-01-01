import { useState } from 'react'
import { ROLES, type Role } from '../../engine/board.ts'
import { swap } from '../route.ts'
import { cx, Status } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

const VOTE = { yes: 'Yes', if: 'Yes, if', no: 'Not yet' } as const, IS = { yes: 'good', if: 'busy', no: 'severe' } as const
export function BoardTab({ lab }: { lab: Lab }) {
  const { board: b, id } = lab, [pick, setPick] = useState<Role>(() => b.members.find((m) => m.vote === 'no')?.role ?? 'cio')
  const m = b.members.find((x) => x.role === pick)!
  const open = (tab: string) => () => { swap('lab', id, tab); document.getElementById('panel')?.scrollIntoView({ block: 'start' }) }
  return <div className="gap big">
    <div className="split"><Head title={b.decision === 'approved' ? 'Approved' : b.decision === 'conditions' ? 'Approved, with conditions' : 'Sent back'}>{b.summary} Each member may only argue from what was measured.</Head>
      {b.conditions.length > 0 && <div className="note"><h3>What would change their minds</h3><ol className="conditions">{b.conditions.slice(0, 6).map((c) => <li key={c.what + c.why}><button type="button" className="plain" onClick={open(c.tab)}>{c.what || c.why}</button><small>{c.why} {ROLES[c.owner].name}.</small></li>)}</ol></div>}</div>
    <div className="bench"><ul>{b.members.map((x) => <li key={x.role}><button type="button" aria-pressed={x.role === pick} onClick={() => setPick(x.role)}><b>{ROLES[x.role].name}</b><Status is={IS[x.vote]}>{VOTE[x.vote]}</Status></button></li>)}</ul>
      <div className="gap"><div><h3>{ROLES[m.role].name}</h3><p className="soft">“{ROLES[m.role].asks}”</p></div><ul className="points">{m.points.map((x) => <li key={x.says} className={cx(x.good ? 'good' : 'bad', x.blocks && 'stops')}><p>{x.says}</p>{!x.good && x.fix && <button type="button" className="quiet" onClick={open(x.tab)}>{x.fix}</button>}</li>)}</ul></div></div>
    {b.tensions.length > 0 && <div className="gap"><Head title="Where they disagree">Good people wanting different good things. Settle these out loud, and write down what you chose.</Head><div className="tensions">{b.tensions.map((t) => <section key={t.about}><h3>{t.about}</h3><blockquote><b>{ROLES[t.between[0]].name}</b>{t.one}</blockquote><blockquote><b>{ROLES[t.between[1]].name}</b>{t.other}</blockquote><p><strong>A way to settle it:</strong> {t.settle}</p></section>)}</div></div>}
  </div>
}
