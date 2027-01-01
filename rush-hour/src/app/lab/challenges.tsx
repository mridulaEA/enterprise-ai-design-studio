import { useEffect } from 'react'
import type { Challenge } from '../../engine/challenges.ts'
import { setDesign, setSlot } from '../store.ts'
import { swap } from '../route.ts'
import { cx, Status } from '../ui.tsx'
import { Head } from './lab.tsx'
import { quickRun, type Lab } from './use.ts'

export function ChallengesTab({ lab, list }: { lab: Lab; list: Challenge[] }) {
  const { slot, id, design, a, evals, controls, attacks, board, s, p } = lab
  const state = { design, a, evals, controls, attacks, board, ...(lab.stale ? {} : { run: lab.run }) }
  const results = list.map((c) => ({ c, r: c.check(state) }))
  const fresh = results.filter((x) => x.r.done && !slot.done.includes(x.c.id)).map((x) => x.c.id)
  const passed = list.filter((c) => slot.done.includes(c.id) || fresh.includes(c.id))
  useEffect(() => { if (fresh.length) setSlot(id, { done: [...slot.done, ...fresh] }) }, [fresh.join(), id]) // eslint-disable-line
  const begin = (c: Challenge) => { if (c.opens) { setDesign(id, () => c.opens!.design); setSlot(id, { shape: c.opens.shape ?? 'steady', evalSeed: 1, evalRuns: 0 }); quickRun(s, p, c.opens.design, c.opens.shape ?? 'steady', slot.seed) } swap('lab', id, c.tab) ; document.querySelector('.labhead')?.scrollIntoView({ block: 'start' }) }
  return <div className="gap big"><Head title={passed.length === list.length ? 'All done' : `${passed.length} of ${list.length} done`}>Each one is checked against the design and the last run, so you cannot pass by saying so. Starting one sets the system up for it. Undo brings your own design back.</Head>
    <ol className="challenges">{results.map(({ c, r }) => { const done = slot.done.includes(c.id) || r.done; return <li key={c.id} className={cx(done && 'done')}><div><h3>{c.title}</h3><p>{c.brief}</p>{done ? <p className="lesson"><strong>What it shows:</strong> {c.lesson}</p> : <details><summary>A hint</summary><p>{c.hint}</p></details>}</div><div><Status is={done ? 'good' : 'busy'}>{done ? 'Done' : 'Open'}</Status><small>{done && !r.done ? 'You did this earlier.' : r.says}</small><button type="button" className={done ? 'quiet' : 'main'} onClick={() => begin(c)}>{done ? 'Do it again' : 'Start'}</button></div></li> })}</ol></div>
}
