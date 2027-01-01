import { useState } from 'react'
import { brief, EXPORTS } from '../../engine/exports.ts'
import { zip } from '../../engine/zip.ts'
import { designCode, openCode } from '../store.ts'
import { go } from '../route.ts'
import { canSave, Copy, useSaver } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

export function ExportTab({ lab }: { lab: Lab }) {
  const [pick, setPick] = useState('pack'), [which, setWhich] = useState(0), [said, setSaid] = useState(''), [code, setCode] = useState(''), save = useSaver()
  const x = EXPORTS.find((e) => e.id === pick)!, pack = { ...lab, declared: lab.declared }, files = x.files(pack), file = files[Math.min(which, files.length - 1)]!
  const mine = lab.id.startsWith('mine'), own = lab.id.replace(/--/g, '-')
  const keep = (name: string, data: Parameters<NonNullable<typeof save>>[1]) => async () => { try { await save!(name, data); setSaid(`${name} is ready.`) } catch { setSaid('It was not saved. You can copy it instead.') } }
  const everything = () => EXPORTS.flatMap((e) => { const f = e.files(pack); return f.map((y) => ({ name: f.length > 1 ? `${own}/${e.id}/${y.name}` : `${own}/${y.name}`, text: y.text })) })
  const open = (text: string) => { const t = text.trim(); let id: string | null = null; if (t.startsWith('{')) { try { const f = JSON.parse(t) as { format?: string; design?: { scenario: string; target: string; area: string; base: string; load: number; knobs: unknown; removed: string[]; products: unknown; faults: unknown }; declared?: string[] }; if (f.format === 'rush-hour-design' && f.design) { const d = f.design; id = openCode(Array.from(new TextEncoder().encode(JSON.stringify({ s: d.scenario, t: d.target, a: d.area, b: d.base, l: d.load, k: d.knobs, r: d.removed, p: d.products, f: d.faults, c: f.declared })), (b) => b.toString(16).padStart(2, '0')).join('')) } } catch { /* not a design file */ } } else id = openCode(t.replace(/^.*#?open--/, '')); if (id) { setCode(''); setSaid(''); go('lab', id) } else setSaid('That is not a design this studio can open.') }
  return <div className="gap big">
    <div className="row between"><Head title="Take it away">Everything below is written from the design on screen, as it stands now.</Head>{save && <button type="button" className="main" onClick={() => keep(`${own}.zip`, zip(everything()))()}>Save it all in one zip</button>}</div>
    <div className="exports"><ul>{EXPORTS.map((e) => <li key={e.id}><button type="button" aria-pressed={e.id === pick} onClick={() => { setPick(e.id); setWhich(0); setSaid('') }}><b>{e.name}</b><small>{e.for}</small></button></li>)}</ul>
      <div className="gap"><p>{x.what}</p>
        {files.length > 1 && <div className="row tight">{files.map((f, i) => <button key={f.name} type="button" className="quiet" aria-pressed={f === file} onClick={() => setWhich(i)}>{f.name}</button>)}</div>}
        <div className="row"><Copy text={file.text}>Copy it</Copy>{save && (canSave(file.name) ? <button type="button" className="quiet" onClick={keep(file.name, file.text)}>Save {file.name}</button> : <button type="button" className="quiet" onClick={() => keep(`${own}-${x.id}.zip`, zip(files))()}>Save {files.length > 1 ? 'these files' : file.name} in a zip</button>)}<span aria-live="polite" className="soft">{said}</span></div>
        <pre tabIndex={0} aria-label={file.name}>{file.text.length > 24000 ? `${file.text.slice(0, 24000)}\n\n… ${(file.text.length - 24000).toLocaleString('en-US')} more characters. Copy or save it to see the rest.` : file.text}</pre>
      </div></div>
    <div className="pair"><div className="gap"><Head title="Send it to someone">A short summary, ready to paste into a message.</Head><pre className="brief">{brief(pack)}</pre><div className="row"><Copy text={() => brief(pack)}>Copy the summary</Copy>{!mine && <Copy text={() => designCode(lab.id)}>Copy the design code</Copy>}</div></div>
      <form className="gap" onSubmit={(e) => { e.preventDefault(); open(code) }}><Head title="Open one you were sent">Paste a design code, a link, or a saved design file.</Head><label htmlFor="design-code" className="sr">Design code, link or file</label><textarea id="design-code" rows={4} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste it here" /><div className="row"><button type="submit" className="quiet" disabled={!code.trim()}>Open it</button></div></form></div>
  </div>
}
