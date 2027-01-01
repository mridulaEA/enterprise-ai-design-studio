import { useState } from 'react'
import { fmt } from '../../engine/model.ts'
import { pack, raw, split, unpack, unread } from '../carry.ts'
import { href } from '../route.ts'
import { dress, dropMine, scenarioOf, store, useStore, type Theme } from '../store.ts'
import { canLink, carryOn, linkFile, unlink, useLink } from '../sync.ts'
import { Choice, Fact, FilePick, framed, hosted, Status, useSaver } from '../ui.tsx'

const when = (at?: number) => (at && at > 1e6 ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '')
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
/** Everything a person has made here, and the ways to take it somewhere else. */
export function WorkPage() {
  const s = useStore((x) => x), link = useLink(), save = useSaver(), [said, setSaid] = useState(''), [sure, setSure] = useState(false)
  const mine = Object.entries(s.mine).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0)), touched = Object.entries(s.slots).filter(([id]) => !s.mine[id] && scenarioOf(id)).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0)), kept = Object.values(s.slots).reduce((n, x) => n + x.saved.length, 0)
  const keep = async () => { try { await save!('rush-hour-work.json', pack(split(store.get()))); setSaid('Saved. Open that file on your other computer, on this same page.') } catch { setSaid('It was not saved.') } }
  const open = async (f?: File) => {
    if (!f) return
    const text = f.size < 60e6 ? await f.text() : '', w = unpack(text)
    if (!w) { setSaid('That is not a file this page has saved.'); return }
    const lost = Object.keys(unread(raw(text), w)).length
    const was = split(store.get()); store.take(w)
    const now = split(store.get()), came = Object.keys(now).filter((id) => id !== 'me' && !now[id]!.gone && now[id]!.at !== was[id]?.at).length, stayed = Object.keys(w).filter((id) => id !== 'me' && !w[id]!.gone).length - came
    setSaid(`${came === 1 ? 'One system' : `${fmt(came)} systems`} came in.${stayed > 0 ? ` ${stayed === 1 ? 'One was' : `${stayed} were`} already here, and as new or newer.` : ''}${lost ? ` ${lost === 1 ? 'One' : lost} could not be read, so ${lost === 1 ? 'it was' : 'they were'} left out.` : ''}`)
  }
  return <><header className="band slim"><h1>Your work</h1><p className="lead">{link.kind === 'account' ? 'It is kept privately with your Claude account, so it is there on every device where you sign in. Nobody else who opens this page can see it.' : link.kind === 'file' && link.state !== 'ask' ? `It is kept in this browser, and in step with ${link.name}.` : 'It is kept in this browser only, until you take it somewhere else.'}</p></header>
    <div className="band panel"><div className="gap big">
      <dl className="facts wide"><Fact name="Systems of your own">{mine.length}</Fact><Fact name="Scenarios you changed">{touched.length}</Fact><Fact name="Versions you kept">{kept}</Fact><Fact name="Night shifts answered">{Object.keys(s.drills).length}</Fact></dl>
      <div className="pair">
        <div className="gap"><h2>Take it with you</h2><p>One file holds everything: your systems, your changes, your kept versions and your answers. Opening a file only ever adds. Where both have the same system, the newer one stays.</p>
          <div className="row">{save && <button type="button" className="main" onClick={() => void keep()}>Save it to a file</button>}<FilePick accept=".json" onFiles={(l) => void open(l[0])}>Open a file</FilePick></div><p className="soft" aria-live="polite">{said}</p></div>
        {link.kind === 'account' ? <div className="gap"><h2>On all your devices</h2><p>{link.state === 'wrong' ? <><Status is="severe">Not in step</Status> {link.says}</> : link.state === 'busy' ? 'Saving…' : <><Status is="good">In step</Status> Last checked at {clock(link.at)}.</>}</p></div>
          : !framed && <div className="gap"><h2>Keep two computers in step</h2><p>Put a file in a folder that OneDrive, Google Drive, Dropbox or iCloud already copies between your computers. This page reads it when you come back, and writes to it when you change something. There is no server of ours in between.</p>
            {!canLink ? <p className="soft">This browser cannot keep a file open for a page. Chrome and Edge on a computer can. Saving and opening a file works everywhere.</p>
              : link.kind === 'none' ? <div className="row"><button type="button" className="quiet" onClick={() => void linkFile('new')}>Start a new file</button><button type="button" className="quiet" onClick={() => void linkFile('open')}>Use the one from my other computer</button></div>
                : link.state === 'ask' ? <div className="row"><button type="button" className="main" onClick={() => void carryOn()}>Carry on with {link.name}</button><button type="button" className="quiet" onClick={unlink}>Stop using it</button></div>
                  : <div className="row"><p>{link.state === 'wrong' ? <Status is="severe">Not in step</Status> : link.state === 'busy' ? 'Saving…' : <><Status is="good">In step</Status> Last checked at {clock(link.at)}.</>}</p><button type="button" className="quiet" onClick={unlink}>Stop using it</button></div>}
            {link.says && <p className="soft" role="status">{link.says}</p>}</div>}
      </div>
      {(mine.length > 0 || touched.length > 0) && <div className="pair">
        {mine.length > 0 && <div className="gap"><h2>Systems of your own</h2><ul className="near one">{mine.map(([id, m]) => <li key={id}><a href={href('lab', id)}><b>{m.scenario.title}</b><small>{[m.pattern.name, m.from ? `from ${m.from}` : '', when(m.at)].filter(Boolean).join(' · ')}</small></a><button type="button" className="plain" aria-label={`Delete ${m.scenario.title}`} onClick={() => dropMine(id)}>Delete</button></li>)}</ul></div>}
        {touched.length > 0 && <div className="gap"><h2>Scenarios you changed</h2><ul className="near one">{touched.slice(0, 20).map(([id, x]) => <li key={id}><a href={href('lab', id)}><b>{scenarioOf(id)!.title}</b><small>{[x.saved.length ? `${x.saved.length} kept` : '', when(x.at)].filter(Boolean).join(' · ')}</small></a></li>)}</ul></div>}</div>}
      <div className="pair">
        {!hosted && <div className="gap"><h2>Light or dark</h2><Choice<Theme> label="How the pages look" hide value={s.theme} options={[['auto', 'As my device'], ['light', 'Light'], ['dark', 'Dark']]} onChange={(theme) => { store.set({ theme }); dress() }} /></div>}
        <div className="gap"><h2>Clear it</h2><p>{link.kind === 'account' ? 'This removes everything you have made here, on all your devices.' : link.kind === 'file' ? `This removes everything you have made here, and from ${link.name} too. To keep what is in the file, stop using it first.` : 'This removes everything you have made here.'} It cannot be brought back, unless you saved a file.</p>
          {sure ? <div className="row"><button type="button" className="main" onClick={() => { store.clear(link.kind !== 'none'); dress(); setSure(false); setSaid('') }}>Yes, clear it all</button><button type="button" className="quiet" onClick={() => setSure(false)}>Keep it</button></div> : <button type="button" className="quiet" onClick={() => setSure(true)}>Clear my work</button>}</div>
      </div>
    </div></div></>
}
