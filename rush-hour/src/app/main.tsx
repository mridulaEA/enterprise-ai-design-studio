import '@fontsource-variable/figtree'
import './style.css'
import { Component, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { LabPage } from './lab/lab.tsx'
import { Catalogue } from './pages/catalogue.tsx'
import { Home } from './pages/home.tsx'
import { Ideas } from './pages/ideas.tsx'
import { Library } from './pages/library.tsx'
import { OnCall } from './pages/oncall.tsx'
import { Portfolio } from './pages/portfolio.tsx'
import { ScenarioPage, StoryPage } from './pages/scenario.tsx'
import { Studio } from './pages/studio.tsx'
import { WorkPage } from './pages/work.tsx'
import { href, swap, useRoute } from './route.ts'
import { openCode, scenarioOf, store, useStorageProblem, useImportNotice } from './store.ts'
import { resume, useLink } from './sync.ts'
import { host } from './ui.tsx'

declare module 'react' { namespace JSX { interface IntrinsicElements { 'claude-people': object; 'claude-comment': object; 'claude-share': object } } }

const NAV = [['scenarios', 'Scenarios'], ['studio', 'Your own'], ['oncall', 'On call'], ['ideas', 'Ideas'], ['portfolio', 'Portfolio'], ['library', 'Library']] as const
const OWNER: Record<string, string> = { scenario: 'scenarios', story: 'scenarios', lab: 'scenarios' }
function Top({ page }: { page: string }) {
  const [open, setOpen] = useState(false), on = OWNER[page] ?? page
  useEffect(() => { setOpen(false) }, [page])
  return <header className="top"><div><a className="brand" href={href('home')}><svg viewBox="0 0 34 24" aria-hidden="true"><path d="M3 18h9L24 6h7" fill="none" stroke="var(--request)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="10" cy="18" r="4" fill="var(--bg)" stroke="var(--ink)" strokeWidth="2.4" /><circle cx="25" cy="6" r="4" fill="var(--bg)" stroke="var(--ink)" strokeWidth="2.4" /></svg>Rush Hour</a>
    <button type="button" className="quiet menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav id="nav" className={open ? 'open' : ''} aria-label="Main">{NAV.map(([id, name]) => <a key={id} href={href(id)} aria-current={on === id ? 'page' : undefined} onClick={() => setOpen(false)}>{name}</a>)}</nav>
    <claude-people /><claude-comment /><claude-share /></div></header>
}
function Foot() {
  const link = useLink()
  return <footer className="foot"><div className="band slim"><div><h2>What is real here, and what is not</h2><p>Prices and limits come from the vendors’ own public lists where they publish them. The rest are our assumptions, and each one says so. Loads, times and scores come from a simulation of the system, not from the system. Test your own before you spend money.</p></div>
    <div><h2>Look things up</h2><ul><li><a href={href('library', 'prices')}>Products, prices and limits</a></li><li><a href={href('library', 'method')}>How the numbers are made</a></li><li><a href={href('library', 'frameworks')}>Safeguards and frameworks</a></li></ul></div>
    <div><h2>Your work</h2><p>{link.kind === 'account' ? 'It is kept privately with your Claude account.' : link.kind === 'file' ? link.state === 'ask' ? `${link.name} is waiting for your permission.` : `It is in step with ${link.name}.` : 'It is kept in this browser only.'}</p><ul><li><a href={href('work')}>{link.kind === 'none' ? 'Take it to another computer' : 'See your work'}</a></li></ul></div></div></footer>
}
class Safe extends Component<{ children: ReactNode; at: string }, { broke: boolean; at: string }> {
  override state = { broke: false, at: this.props.at }
  static getDerivedStateFromError() { return { broke: true } }
  static getDerivedStateFromProps(p: { at: string }, s: { at: string; broke: boolean }) { return p.at === s.at ? null : { at: p.at, broke: false } }
  override render() { return this.state.broke ? <div className="band gap"><h1>This page has stopped</h1><p>Something went wrong while drawing it. Your saved work is safe.</p><div className="row"><a className="button main" href={href('home')}>Go to the start</a><button type="button" className="quiet" onClick={() => location.reload()}>Load it again</button></div></div> : this.props.children }
}
const Lost = ({ what }: { what: string }) => <div className="band gap"><h1>No such {what}</h1><p>It may have been renamed, or it was made in another browser.</p><div className="row"><a className="button main" href={href('scenarios')}>See all scenarios</a></div></div>
function Messages(){
  const error=useStorageProblem(),note=useImportNotice()
  return <>{error&&<div className="band slim note" role="alert">{error} <button type="button" className="quiet" onClick={store.retry}>Retry saving</button></div>}{note&&<div className="band slim note" role="status">{note} <button type="button" className="quiet" onClick={store.dismiss}>Dismiss</button></div>}</>
}
function App() {
  const r = useRoute(), known = r.id && scenarioOf(r.id)
  useEffect(() => { if (r.page === 'open') { const id = openCode(r.id); swap(id ? 'lab' : 'home', id ?? '') } }, [r.page, r.id])
  useEffect(() => { document.documentElement.lang = 'en'; const s = r.id ? scenarioOf(r.id) : undefined; if (self === top) document.title = s ? `${s.title} · Rush Hour studio` : 'Rush Hour studio' }, [r])
  const page = r.page === 'scenarios' ? <Catalogue start={r.id} /> : r.page === 'scenario' ? (known ? <ScenarioPage id={r.id} /> : <Lost what="scenario" />) : r.page === 'story' ? (known ? <StoryPage id={r.id} /> : <Lost what="scenario" />) : r.page === 'lab' ? (known ? <LabPage key={r.id} id={r.id} /> : <Lost what="scenario" />)
    : r.page === 'studio' ? <Studio tab={r.id} /> : r.page === 'oncall' ? <OnCall id={r.id} /> : r.page === 'ideas' ? <Ideas id={r.id} /> : r.page === 'portfolio' ? <Portfolio /> : r.page === 'library' ? <Library tab={r.id} at={r.tab} /> : r.page === 'work' ? <WorkPage /> : r.page === 'open' ? <div className="band"><p>Opening the design…</p></div> : <Home />
  return <><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to the page</a><Top page={r.page} /><Messages /><main id="main" tabIndex={-1}><Safe at={`${r.page}/${r.id}`}>{page}</Safe></main><Foot /></>
}
const start = (kept?: unknown) => { if (kept) store.restore(kept); createRoot(document.getElementById('root')!).render(<App />); void resume() }
type Hot = { ready?(f: (d: unknown) => void): void; snapshot?(f: () => unknown): void; data?: unknown }
const hot = (host() as { hot?: Hot } | undefined)?.hot
// A hosted page can be replaced while someone is using it. This hands their work to the next version.
hot?.snapshot?.(() => store.get())
if (hot?.ready) hot.ready(start); else start()
