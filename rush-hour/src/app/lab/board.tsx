import { useEffect, useRef, useState } from 'react'
import { ROLES, type Role } from '../../engine/board.ts'
import { designPack } from '../../engine/exports.ts'
import { swap } from '../route.ts'
import { cx, host, Status } from '../ui.tsx'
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
      <div className="gap"><div><h3>{ROLES[m.role].name}</h3><p className="soft">“{ROLES[m.role].asks}”</p></div><ul className="points">{m.points.map((x) => <li key={x.says} className={cx(x.good ? 'good' : 'bad', x.blocks && 'blocks')}><p>{x.says}</p>{!x.good && x.fix && <button type="button" className="quiet" onClick={open(x.tab)}>{x.fix}</button>}</li>)}</ul></div></div>
    {b.tensions.length > 0 && <div className="gap"><Head title="Where they disagree">Good people wanting different good things. Settle these out loud, and write down what you chose.</Head><div className="tensions">{b.tensions.map((t) => <section key={t.about}><h3>{t.about}</h3><blockquote><b>{ROLES[t.between[0]].name}</b>{t.one}</blockquote><blockquote><b>{ROLES[t.between[1]].name}</b>{t.other}</blockquote><p><strong>A way to settle it:</strong> {t.settle}</p></section>)}</div></div>}
    <SecondOpinion lab={lab} />
  </div>
}
interface Asker { (input: string, o?: { onText?: (t: { text: string }) => void; signal?: AbortSignal; modelTier?: string }): Promise<{ text: string; truncated?: boolean }> }
/** Appears only where the page can ask a live model. The studio's own numbers stay as they are: the model may argue with them, not change them. */
function SecondOpinion({ lab }: { lab: Lab }) {
  const [ask, setAsk] = useState<{ fn: Asker } | null>(null), [text, setText] = useState(''), [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle'), stop = useRef<AbortController | null>(null)
  useEffect(() => { let live = true; host()?.use?.('sample').then((f) => { if (live && typeof f === 'function') setAsk({ fn: f as Asker }) }).catch(() => undefined); return () => { live = false; stop.current?.abort() } }, [])
  if (!ask) return null
  const go = async () => {
    stop.current?.abort(); const c = new AbortController(); stop.current = c; setState('busy'); setText('')
    try {
      const r = await ask.fn(`You are a careful, experienced reviewer of enterprise AI systems. Below is a design and everything that was measured about it in a simulator. Write for a mixed group of business and technical people, in plain words and short sentences.\n\nGive exactly four short sections with these headings on their own lines, and no others:\nWhat worries me most\nWhat the numbers do not show\nOne thing I would try first\nA question for the owner\n\nDo not invent figures. If you use a number, it must be in the material. Keep it under 260 words. Plain text only.\n\nMATERIAL\n${designPack({ ...lab, declared: lab.declared }).slice(0, 15000)}`, { signal: c.signal, modelTier: 'default', onText: (t) => setText(t.text) })
      setText(r.text); setState('done')
    } catch (e) { if (!c.signal.aborted) { setState('failed'); const code = (e as { code?: string }).code; if (code === 'not_granted') setAsk(null) } }
  }
  return <div className="gap opinion"><Head title="A second opinion from Claude">Sends this design and its results to Claude, using your own account. It can disagree with everything here. It cannot change a number.</Head>
    <div className="row"><button type="button" className="main" onClick={state === 'busy' ? () => { stop.current?.abort(); setState('idle') } : go}>{state === 'busy' ? 'Stop' : text ? 'Ask again' : 'Ask for it'}</button></div>
    {state === 'failed' && <p>That did not work. Wait a minute and try again.</p>}
    {text && <div className="answer" aria-live="polite">{text.split(/\n+/).map((l, i) => (/^(What worries me most|What the numbers do not show|One thing I would try first|A question for the owner)/i.test(l.trim()) ? <h3 key={i}>{l.replace(/[:#*]/g, '').trim()}</h3> : l.trim() ? <p key={i}>{l}</p> : null))}</div>}</div>
}
