import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  FlaskConical,
  WandSparkles,
  Bookmark,
  ChevronDown,
  CircleHelp,
  Download,
  FolderOpen,
  GitCompareArrows,
  LayoutGrid,
  Map,
  Moon,
  Play,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trophy,
  Workflow,
  X,
  Square,
  Check,
  Info,
  ArrowRight,
  CheckCircle2,
  Volume2,
  VolumeX,
  FileUp,
} from 'lucide-react'
import { scenarios, type Scenario } from './catalog'
import { type Config, type Part, simulate, defaults, models, updateConfig } from './engine'
import {
  validated,
  details,
  fmt,
  usd,
  time,
  goals,
  fresh,
  controls,
  report,
  download,
  type Design,
  type Saved,
  type Result,
} from './design'
import {
  Controls,
  Metrics,
  Advanced,
  Input,
  ModelPicker,
  Toggle,
  metrics,
  Sparkline,
  sweep,
} from './Controls'
import { Graph, icons, colors, exportDiagram } from './Graph'
import { ModelReview } from './ModelReview'
import { Generator } from './Generator'
import { remember } from './custom'
import { Lab } from './Lab'
import { Library, Path } from './Library'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import './style.css'

const key = 'forma-1:'
function load<T>(k: string, def: T): T {
  try {
    return JSON.parse(localStorage.getItem(key + k) ?? 'null') ?? def
  } catch {
    return def
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(key + k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
function getDesign(s: Scenario) {
  try {
    return validated(load('draft:' + s.id, null))
  } catch {
    return fresh(s)
  }
}
function route() {
  const [, page, id, view] = location.hash.split('/')
  const s =
    scenarios.find((x) => x.id === id) ?? scenarios.find((x) => x.id === load('recent', '')) ?? scenarios[0]
  return { page: page || 'studio', s, view }
}
function Modal({
  title,
  close,
  children,
  large = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  large?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={large ? 'large' : ''}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="section-heading">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </dialog>
  )
}
const pageLinks = [
  ['studio', 'Design studio', Workflow],
  ['scenarios', 'Scenarios', LayoutGrid],
  ['lab', 'Simulation lab', FlaskConical],
  ['path', 'Learning path', Map],
] as const
const tabs = [
  ['diagram', 'Architecture', Workflow],
  ['challenges', 'Challenges', Trophy],
  ['review', 'Governance', ShieldCheck],
  ['compare', 'Compare', GitCompareArrows],
] as const
type Tab = (typeof tabs)[number][0]
function App() {
  const [screen, screenTo] = useState(route)
  const { s: catalogCase, page } = screen
  const [d, put] = useState(() => getDesign(catalogCase))
  const s = useMemo(
    () => (d.id === catalogCase.id && d.revision ? { ...catalogCase, ...d.revision } : catalogCase),
    [catalogCase, d.revision, d.id],
  )
  const [light, theme] = useState(() => load('light', false))
  const [modal, show] = useState('')
  const [inspected, inspect] = useState<Part>('app')
  const [metric, measure] = useState(0)
  const [tab, select] = useState<Tab>('diagram')
  const [saved, save] = useState<Saved[]>(() => {
    const entries = load<unknown>('saved', [])
    if (!Array.isArray(entries)) return []
    return entries.flatMap((x) => {
      try {
        const design = validated(x)
        if (
          typeof x.name !== 'string' ||
          !x.name.trim() ||
          typeof x.savedAt !== 'string' ||
          !Number.isFinite(Date.parse(x.savedAt))
        )
          return []
        return [{ ...design, name: x.name.trim(), savedAt: x.savedAt }]
      } catch {
        return []
      }
    })
  })
  const [choice, compareTo] = useState('')
  const [stamp, setStamp] = useState(0)
  const [fileError, showError] = useState('')
  const [message, toast] = useState('')
  const [storageError, warn] = useState(false)
  const [run, start] = useState(0)
  const [name, rename] = useState('')
  const [step, jump] = useState(0)
  const [auto, play] = useState(false)
  const [voice, narrate] = useState(false)
  const [remove, askRemove] = useState('')
  const c = d.config
  const r = simulate(s, c)
  const tasks = goals(s, c, r, d.achieved)
  const count = controls.filter((_, i) => d.checks[i]?.trim()).length
  const map = details(s, c)
  const partKeys = r.architecture.keys
  const part = partKeys.includes(inspected) ? inspected : 'app'
  const selectedNode = r.architecture.byId[part]
  const active = run > 0
  const walk = screen.view === 'build' && page === 'studio'
  const brief = screen.view === 'brief' && page === 'studio'
  const current = walk ? 'walk' : brief ? 'brief' : modal
  const onPart = (p: Part) => {
    inspect(p)
    show('part')
  }
  const set = (updates: Partial<Config>) =>
    put((old) => ({ ...old, config: updateConfig(s, old.config, updates) }))
  const settings = { s, c, set }
  const close = () => {
    show('')
    if (walk || brief) location.hash = '/studio/' + s.id
  }
  function notify(t: string) {
    toast(t)
    setStamp(Date.now())
  }
  function store(k: string, v: unknown) {
    if (!write(k, v)) warn(true)
  }
  function saveAll(next: Saved[]) {
    save(next)
    store('saved', next)
  }
  function restore(x: Design) {
    const v = validated(x)
    if (v.custom && !remember(v.custom, scenarios)) warn(true)
    store('draft:' + v.id, v)
    put(v)
    select('diagram')
    show('')
    location.hash = '/studio/' + v.id
    notify('Design loaded')
  }
  useEffect(() => {
    const update = () => {
      const next = route()
      screenTo(next)
      put(getDesign(next.s))
      select('diagram')
      show('')
      start(0)
      play(false)
      narrate(false)
      jump(load('step:' + next.s.id, 0))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    jump(load('step:' + s.id, 0))
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    if (s.id !== d.id) return
    const achieved = tasks.flatMap((t, i) =>
      (t[2] && (i !== 4 || count === controls.length)) || d.achieved.includes(i) ? [i] : [],
    )
    if (achieved.length !== d.achieved.length) put({ ...d, achieved })
    store('draft:' + s.id, { ...d, achieved })
    store('recent', s.id)
  }, [s, d])
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => toast(''), 2700)
    return () => clearTimeout(t)
  }, [message, stamp])
  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    store('light', light)
  }, [light])
  useEffect(() => {
    if (!active) return
    const t = window.setInterval(() => start((old) => old + 1), 125)
    return () => window.clearInterval(t)
  }, [active])
  useEffect(() => {
    if (run > 48) {
      start(0)
      show('results')
    }
  }, [run])
  useEffect(() => {
    if (!walk) return
    store('step:' + s.id, step)
    let timer: number
    const advance = () => {
      if (auto)
        timer = window.setTimeout(
          () => {
            if (step < 3) jump(step + 1)
            else play(false)
          },
          voice ? 900 : 12500,
        )
    }
    if (voice && 'speechSynthesis' in window) {
      const v = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith('en'))
      if (v) {
        const speech = new SpeechSynthesisUtterance(s.stages[step])
        speech.voice = v
        speech.onend = advance
        speech.onerror = () => narrate(false)
        speechSynthesis.speak(speech)
      } else {
        notify('No local English voice available')
        narrate(false)
      }
    } else advance()
    return () => {
      clearTimeout(timer)
      if (voice && 'speechSynthesis' in window) speechSynthesis.cancel()
    }
  }, [step, auto, voice, walk])
  function saveNew() {
    if (!name.trim()) return
    saveAll([{ ...d, name: name.trim(), savedAt: new Date().toISOString() }, ...saved])
    show('')
    notify('Saved to this browser')
  }
  const model = models.find((m) => m.name === c.model)!
  const target = saved.find((x) => x.savedAt === choice && x.id === s.id)
  const base = target?.config ?? defaults(s),
    other = simulate(target?.revision ? { ...catalogCase, ...target.revision } : catalogCase, base)
  const [label, service, description, tip] = map[part]
  const stats = r.parts[part]
  const PartIcon = icons[part] ?? icons[selectedNode.role]
  const stages = ['Identity & access', 'Data & context', 'Decision flow', 'Quality & operations']
  const focus: Part[][] = [
    ['client', 'gateway', 'identity', 'redact'],
    [
      'cache',
      'data',
      'ingest',
      'stream',
      'queue',
      'transform',
      'ocr',
      'transcribe',
      'embed',
      'vector',
      'index',
      'feature',
      'search',
      'graph',
      'enrich',
      'batch',
    ],
    [
      'app',
      'model',
      'guard',
      'tool',
      'rules',
      'approval',
      'rerank',
      'training',
      'reconcile',
      'forecast',
      'twin',
      'router',
    ],
    ['monitor', 'evaluate', 'registry', 'archive', 'delivery', 'audit', 'notify', 'ledger'],
  ]
  const openSave = () => {
    rename(s.title + ' · ' + (saved.filter((x) => x.id === s.id).length + 1))
    show('save')
  }
  const calculate = (i: number) => {
    measure(i)
    show('metric')
  }
  const nav = (id: string) => '/studio/' + id
  const trending = active ? simulate(s, { ...c, load: c.load * (0.3 + 0.7 * Math.min(1, run / 40)) }) : r
  const fmtMetric = metrics[metric]
  const runSummary = (
    <>
      <div className="fact-grid">
        {[
          ['Monthly cost', usd(r.cost)],
          ['P95 latency', time(r.latency)],
          ['Failed requests', fmt(r.error, 2) + '%'],
          ['Peak demand', fmt(r.rps, 2) + ' req/s'],
        ].map(([t, v]) => (
          <div key={t}>
            <small>{t}</small>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <a className="outline" href={'#/lab/' + s.id + '/observe'}>
        Explore synthetic traces <ArrowRight />
      </a>
      <h3>{r.healthy ? 'Within configured targets' : 'Design needs attention'}</h3>
      <p>
        {map[r.bottleneck][0]} has the highest capacity use at {fmt(r.util)}%.{' '}
        {r.error > 0 ? 'Excess or unavailable requests are counted as failures.' : ''}
      </p>
      <ul>
        {r.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="muted">
        Modeled peak after a load ramp. No requests were sent to a provider. These values omit
        region-specific rates, storage growth, egress, staffing and taxes.
      </p>
    </>
  )
  return (
    <>
      <header>
        <div className="top">
          <a className="brand" href={'#' + nav(s.id)}>
            <img src={import.meta.env.MODE === 'pages' ? './forma.svg' : '/forma.svg'} alt="" />
            Forma
          </a>
          <nav>
            {pageLinks.map(([id, title, Icon]) => (
              <a
                key={id}
                href={'#' + (id === 'studio' ? nav(s.id) : id === 'lab' ? '/lab/' + s.id : '/' + id)}
                className={page === id ? 'active' : ''}
              >
                <Icon />
                {title}
              </a>
            ))}
          </nav>
          <div className="utilities">
            <button className="ghost new-design" aria-label="New design" onClick={() => show('generate')}>
              <WandSparkles />
              <span>New design</span>
            </button>
            <button
              className="ghost"
              aria-label="My designs"
              onClick={() => {
                showError('')
                show('saved')
              }}
            >
              <FolderOpen />
              <span>My designs</span>
            </button>
            {import.meta.env.MODE === 'pages' && (
              <a className="ghost suite-link" aria-label="Rush Hour studio" href="./rush-hour/">
                <ArrowRight />
                <span>Rush Hour</span>
              </a>
            )}
            <span className="divider" />
            <button
              className="icon"
              aria-label={light ? 'Dark theme' : 'Light theme'}
              onClick={() => theme(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </button>
            <button className="icon" aria-label="Help" onClick={() => show('help')}>
              <CircleHelp />
            </button>
          </div>
        </div>
      </header>
      {storageError && (
        <div className="warning">
          Local storage unavailable. Export your changes before closing this tab.
        </div>
      )}
      {page === 'scenarios' ? (
        <Library />
      ) : page === 'lab' ? (
        <Lab key={s.id} {...settings} view={screen.view} advanced={() => show('advanced')} />
      ) : page === 'path' ? (
        <Path />
      ) : (
        <main>
          <div className="hero">
            <div className="headline">
              <h1>
                <a href="#/scenarios" title="Change scenario">
                  {s.title}
                  <ChevronDown />
                </a>
              </h1>
              <div className="meta">
                <span className="tag">{s.family}</span>
                <span>{s.industry}</span>
                <i />
                <span>{s.level}</span>
                <i />
                <a href={'#' + nav(s.id) + '/brief'}>
                  View brief
                  <ArrowRight />
                </a>
                <button className="agent-open" aria-label="Design agents" onClick={() => show('agents')}>
                  <WandSparkles /> Design agents{' '}
                  <span>
                    · {c.generated ? 'Live plan' : 'Local'} · {partKeys.length} components
                  </span>
                </button>
              </div>
            </div>
            <div className="actions">
              <button
                className="outline icon save"
                title="Save design"
                aria-label="Save design"
                onClick={openSave}
              >
                <Bookmark />
              </button>
              <a className="outline" href={'#' + nav(s.id) + '/build'}>
                <BookOpen />
                Walkthrough
              </a>
              <button className="outline" onClick={() => show('export')}>
                <Download />
                Export
              </button>
              <button
                className="primary"
                onClick={() => {
                  select('diagram')
                  start(active ? 0 : 1)
                }}
              >
                {active ? (
                  <>
                    <Square fill="currentColor" />
                    Stop simulation
                  </>
                ) : (
                  <>
                    <Play fill="currentColor" />
                    Run simulation
                  </>
                )}
              </button>
            </div>
          </div>
          {r.fault && (
            <p className="fault-banner">
              Component offline · {map[r.fault][0]}{' '}
              <button className="outline" onClick={() => set({ nodeFault: undefined })}>
                Restore component
              </button>
            </p>
          )}
          <div className="work">
            <div className="panel board">
              <div className="tabs">
                {tabs.map(([id, t, Icon]) => (
                  <button key={id} className={id === tab ? 'active' : ''} onClick={() => select(id)}>
                    <Icon />
                    {t}
                    {id === 'challenges' && <span className="counter">{d.achieved.length}/5</span>}
                  </button>
                ))}
              </div>
              {tab === 'diagram' ? (
                <Graph {...{ s, c, r: trending, open: onPart, running: active }} />
              ) : (
                <section className="inner">
                  {tab === 'challenges' ? (
                    <>
                      <h2>
                        Stress tests <span className="tag">{d.achieved.length} of 5 complete</span>
                      </h2>
                      <p>
                        Experiment with the controls. Achievements stay with this design after you change
                        settings.
                      </p>
                      {tasks.map(([t, desc], i) => (
                        <div key={t} className={'row' + (d.achieved.includes(i) ? ' done' : '')}>
                          <b>{d.achieved.includes(i) ? <Check /> : i + 1}</b>
                          <div>
                            <h3>{t}</h3>
                            <p>{desc}</p>
                          </div>
                        </div>
                      ))}
                      <button
                        className="outline"
                        onClick={() => {
                          put({ ...fresh(catalogCase), checks: d.checks })
                          notify('Challenge progress and settings reset')
                        }}
                      >
                        <RotateCcw />
                        Start over
                      </button>
                    </>
                  ) : tab === 'review' ? (
                    <>
                      <h2>
                        Review evidence <span className="tag">{count}/8 recorded</span>
                      </h2>
                      <p>
                        {s.risk} {s.test}
                      </p>
                      <p className="muted">
                        Self-reported notes only. Use synthetic examples and omit client identifiers and
                        secrets. Entries stay on this device and appear in exports.
                      </p>
                      {controls.map(([title, note], i) => (
                        <label className="review" key={title}>
                          <b>
                            {d.checks[i]?.trim() && <CheckCircle2 />}
                            {title}
                          </b>
                          <span>{note}</span>
                          <input
                            maxLength={500}
                            value={d.checks[i] ?? ''}
                            placeholder="Evidence reference and owner"
                            onChange={(e) => put({ ...d, checks: { ...d.checks, [i]: e.target.value } })}
                          />
                        </label>
                      ))}
                    </>
                  ) : (
                    <>
                      <h2>Compare designs</h2>
                      <p>
                        Compare this draft with the starting design or a saved version of the same scenario.
                      </p>
                      <div className="paired">
                        <select
                          aria-label="Baseline"
                          value={target?.savedAt ?? ''}
                          onChange={(e) => compareTo(e.target.value)}
                        >
                          <option value="">Original baseline</option>
                          {saved
                            .filter((x) => x.id === s.id)
                            .map((x) => (
                              <option key={x.savedAt} value={x.savedAt}>
                                {x.name}
                              </option>
                            ))}
                        </select>
                        <button className="outline" onClick={openSave}>
                          <Bookmark />
                          Save version
                        </button>
                      </div>
                      <table>
                        <thead>
                          <tr>
                            <th>Measure</th>
                            <th>Baseline</th>
                            <th>Current</th>
                            <th>Change</th>
                          </tr>
                        </thead>
                        <tbody>
                          {metrics.map(({ name, k, format }) => (
                            <tr key={name}>
                              <td>{name}</td>
                              <td>{format(other[k])}</td>
                              <td>{format(r[k])}</td>
                              <td>
                                {r[k] > other[k] ? '+' : ''}
                                {fmt((100 * (r[k] - other[k])) / other[k])}%
                              </td>
                            </tr>
                          ))}
                          <tr>
                            <td>Errors</td>
                            <td>{fmt(other.error)}%</td>
                            <td>{fmt(r.error)}%</td>
                            <td>{fmt(r.error - other.error)} pp</td>
                          </tr>
                        </tbody>
                      </table>
                      <h3>Configuration changes</h3>
                      {d.revision && (
                        <p>
                          Revised architecture · {partKeys.length} components. {s.brief}
                        </p>
                      )}
                      {(Object.keys({ ...base, ...c }) as (keyof Config)[])
                        .filter(
                          (k) =>
                            k !== 'generationReview' && JSON.stringify(base[k]) !== JSON.stringify(c[k]),
                        )
                        .map((k) => (
                          <p key={k}>
                            {k === 'generated'
                              ? 'Component plan · ' +
                                other.architecture.keys.join(' → ') +
                                ' / ' +
                                partKeys.join(' → ')
                              : k +
                                ' · ' +
                                String(base[k] ?? 'Default') +
                                ' → ' +
                                String(c[k] ?? 'Default')}
                          </p>
                        ))}
                      {JSON.stringify(base) === JSON.stringify(c) && !d.revision && <p>No changes yet.</p>}
                    </>
                  )}
                </section>
              )}
            </div>
            <Controls
              {...settings}
              reset={() => {
                set({ ...defaults(s), nodeFault: undefined, driverUnits: undefined, skipReview: undefined })
                notify('Starting settings restored')
              }}
              advanced={() => show('advanced')}
            />
          </div>
          {active && <progress max={48} value={run} aria-label="Simulation progress" />}
          <Metrics {...{ s, c, r: trending }} open={calculate} />
          <div className="footer">
            <button onClick={() => show('help')}>
              <Info />
              Illustrative estimates
            </button>
            <span>{fmt(c.users * c.load * c.requests, 0)} requests / day</span>
            <span>{fmt(r.error, 2)}% errors</span>
            <button onClick={() => show('results')}>
              View analysis <ArrowRight />
            </button>
          </div>
        </main>
      )}
      {current === 'brief' && (
        <Modal title="Scenario brief" close={close}>
          <h2>{s.title}</h2>
          <p>{s.brief}</p>
          <div className="fact-grid">
            <div>
              <small>Daily users</small>
              <b>{fmt(s.users)}</b>
            </div>
            <div>
              <small>Requests / user</small>
              <b>{fmt(s.requests)}</b>
            </div>
            <div>
              <small>Monthly budget</small>
              <b>{usd(s.budget)}</b>
            </div>
            <div>
              <small>P95 target</small>
              <b>{time(s.latency)}</b>
            </div>
          </div>
          {d.custom && !d.revision && (
            <>
              <h3>{d.custom.origin} review</h3>
              <p>{d.custom.review}</p>
            </>
          )}
          {c.generationReview && (!d.custom || d.revision) && (
            <>
              <h3>Architecture review</h3>
              <small>
                Based on the generated proposal. Later configuration changes require a new review.
              </small>
              <p>{c.generationReview}</p>
            </>
          )}
          <h3>Success measure</h3>
          <p>{s.metric}.</p>
          <h3>Production risk</h3>
          <p>{s.risk}</p>
          <h3>Acceptance test</h3>
          <p>{s.test}</p>
          <h3>Proposed components</h3>
          {partKeys.map((k) => (
            <details key={k}>
              <summary>
                {map[k][0]} · {map[k][1]}
              </summary>
              <p>{map[k][2]}</p>
            </details>
          ))}
          <div className="end">
            <button className="outline" onClick={close}>
              Open studio
            </button>
            <a className="primary" href={'#' + nav(s.id) + '/build'}>
              Walkthrough <ArrowRight />
            </a>
          </div>
        </Modal>
      )}
      {current === 'walk' && (
        <Modal large title={s.title} close={close}>
          <div className="paired">
            <span className="tag">Step {step + 1} of 4</span>
            <button className="ghost" onClick={() => play(!auto)}>
              {auto ? 'Pause' : 'Auto play'}
            </button>
            {'speechSynthesis' in window && (
              <button className="icon" aria-label="Toggle narration" onClick={() => narrate(!voice)}>
                {voice ? <Volume2 /> : <VolumeX />}
              </button>
            )}
          </div>
          <h2>{stages[step]}</h2>
          <p>{s.stages[step]}</p>
          <Graph
            s={s}
            c={c}
            r={r}
            focus={focus[step]}
            open={(k) => {
              inspect(k)
              show('walk-part')
            }}
          />
          {modal === 'walk-part' && (
            <p>
              <b>{label}</b> · {description}
            </p>
          )}
          <div className="end">
            <button
              className="ghost"
              onClick={() => {
                jump(0)
                play(false)
                show('')
              }}
            >
              Restart
            </button>
            <button
              className="outline"
              disabled={step === 0}
              onClick={() => {
                jump(step - 1)
                show('')
              }}
            >
              Back
            </button>
            <button
              className="primary"
              onClick={() => {
                if (step === 3) {
                  store('completed:' + s.id, true)
                  close()
                } else {
                  jump(step + 1)
                  show('')
                }
              }}
            >
              {step === 3 ? 'Finish walkthrough' : 'Next'}
              <ArrowRight />
            </button>
          </div>
        </Modal>
      )}
      {current === 'part' && (
        <Modal title={label} close={close}>
          <h2>
            <PartIcon color={colors[part] ?? colors[selectedNode.role]} />
            {service}
          </h2>
          <p>{description}</p>
          <p className="muted">
            Depends on {selectedNode.after.map((id) => map[id][0]).join(' · ') || 'the incoming workload'}.
            {r.critical.includes(part)
              ? ' On the critical path.'
              : ' Parallel or bypassed on the current path.'}
          </p>
          <div className="fact-grid">
            {[
              ['Demand', fmt(stats.demand, 2) + ' ' + stats.unit],
              ['Limit', fmt(stats.limit) + ' ' + stats.unit],
              ['Monthly cost', usd(stats.cost)],
              ['Capacity used', fmt(stats.util) + '%'],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <p>{tip}</p>
          <button
            className="outline"
            onClick={() => set({ nodeFault: c.nodeFault === part ? undefined : part })}
          >
            {c.nodeFault === part ? 'Restore component' : 'Simulate component outage'}
          </button>
          {part === 'model' ? (
            <>
              <ModelPicker {...settings} />
              <p>
                {model.ml
                  ? usd(model.input) + ' per million predictions'
                  : usd(model.input) + ' / ' + usd(model.output) + ' per million input / output tokens'}
                . Base latency {model.ms} ms.
              </p>
              <Input c={c} set={set} k="quota" />
              <Toggle c={c} set={set} k="failover" />
              <ModelReview {...settings} />
            </>
          ) : part === 'guard' ? (
            <Toggle c={c} set={set} k="guardrails" />
          ) : (
            <Input
              c={c}
              set={set}
              k={part === 'client' ? 'users' : part === 'cache' ? 'cache' : 'replicas'}
            />
          )}
          {part === 'app' && (
            <details>
              <summary>Inside the workflow</summary>
              <ol>
                {s.stages.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </details>
          )}
          <div className="end">
            <button className="outline" onClick={() => show('advanced')}>
              Advanced settings
            </button>
            <button className="primary" onClick={close}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {current === 'advanced' && (
        <Modal title="Advanced settings" close={close}>
          <Advanced {...settings} />
          <div className="end">
            <button className="primary" onClick={close}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {current === 'results' && (
        <Modal title="Simulation analysis" close={close}>
          {runSummary}
          <div className="end">
            <button className="outline" onClick={() => show('advanced')}>
              Tune settings
            </button>
            <button
              className="primary"
              onClick={() => {
                select('compare')
                close()
              }}
            >
              Compare designs
            </button>
          </div>
        </Modal>
      )}
      {current === 'metric' && (
        <Modal title={fmtMetric.name} close={close}>
          <h2>{fmtMetric.format(r[fmtMetric.k])}</h2>
          <div className="big-chart" style={{ color: fmtMetric.color }}>
            <Sparkline values={sweep(s, c).map((v) => v[fmtMetric.k])} />
          </div>
          <p>
            Relative response over 48 synthetic load samples from 19% to 100% of your selected traffic. Each
            sample models sustained demand at that level.
          </p>
          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Per month</th>
                <th>Latency</th>
                <th>Use</th>
              </tr>
            </thead>
            <tbody>
              {partKeys.map((k) => (
                <tr key={k}>
                  <td>{map[k][0]}</td>
                  <td>{usd(r.parts[k].cost)}</td>
                  <td>{time(r.parts[k].ms)}</td>
                  <td>{fmt(r.parts[k].util)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Model rates per million {model.ml ? 'predictions' : 'tokens'} · {usd(model.input)}
            {!model.ml ? ' input / ' + usd(model.output) + ' output' : ''}. Includes illustrative
            infrastructure charges.
          </p>
        </Modal>
      )}
      {current === 'save' && (
        <Modal title="Save design" close={close}>
          <p>Save a named snapshot of settings, evidence and challenge progress in this browser.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveNew()
            }}
          >
            <label className="input-stack">
              Design name
              <input autoFocus maxLength={90} value={name} onChange={(e) => rename(e.target.value)} />
            </label>
            <div className="end">
              <button className="primary" disabled={!name.trim()}>
                Save version
              </button>
            </div>
          </form>
        </Modal>
      )}
      {current === 'saved' && (
        <Modal title="My designs" close={close}>
          <p>
            Saved versions stay in this browser. Opening a version replaces that scenario’s current draft.
          </p>
          {saved.map((x) => (
            <div className="paired saved" key={x.savedAt}>
              <div>
                <b>{x.name}</b>
                <small>
                  {scenarios.find((s) => s.id === x.id)?.title} · {new Date(x.savedAt).toLocaleDateString()}
                </small>
              </div>
              <button
                className="ghost"
                onClick={() => {
                  if (remove === x.savedAt) {
                    saveAll(saved.filter((v) => v !== x))
                    askRemove('')
                  } else askRemove(x.savedAt)
                }}
              >
                {remove === x.savedAt ? 'Confirm removal' : 'Remove'}
              </button>
              <button className="outline" onClick={() => restore(x)}>
                Open
              </button>
            </div>
          ))}
          {fileError && <p role="alert">{fileError}</p>}
          {!saved.length && <p>No saved versions yet. Use the bookmark in the studio to save a design.</p>}
          <div className="end">
            <label className="outline file">
              <FileUp />
              Import JSON
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    if (f.size > 200000) throw Error()
                    restore(JSON.parse(await f.text()))
                  } catch {
                    showError('Invalid design file. Choose an exported JSON file.')
                    if (e.target) e.target.value = ''
                  }
                }}
              />
            </label>
            <button className="primary" onClick={openSave}>
              Save current design
            </button>
          </div>
        </Modal>
      )}
      {current === 'export' && (
        <Modal title="Export design" close={close}>
          <p>
            {s.title} · Includes the current settings and your review notes. Check the file before sharing
            it.
          </p>
          <div hidden className="export-frame">
            <Graph {...{ s, c, r }} print open={() => {}} />
          </div>
          <div className="choices">
            <button
              className="outline"
              onClick={() => download(s.id + '-architecture.svg', exportDiagram(s, c, r), 'image/svg+xml')}
            >
              <Download />
              Architecture diagram · SVG
            </button>
            <button
              className="outline"
              onClick={() => download(s.id + '-review.md', report(s, d), 'text/markdown')}
            >
              <Download />
              Architecture review · Markdown
            </button>
            <button
              className="outline"
              onClick={() =>
                download(
                  s.id + '-design.json',
                  JSON.stringify({ ...d, architecture: r.architecture }, null, 2),
                  'application/json',
                )
              }
            >
              <Download />
              Editable design · JSON
            </button>
            <button
              className="outline"
              onClick={() =>
                download(
                  s.id + '-costs.csv',
                  [
                    'Component,Service,Monthly USD,Utilization %,Latency ms',
                    ...partKeys.map((k) =>
                      [
                        '"' + map[k][0].replace(/^[=+@-]/, (m) => "'" + m).replaceAll('"', '""') + '"',
                        JSON.stringify(map[k][1]),
                        r.parts[k].cost.toFixed(2),
                        r.parts[k].util.toFixed(2),
                        r.parts[k].ms.toFixed(2),
                      ].join(','),
                    ),
                  ].join('\n'),
                  'text/csv',
                )
              }
            >
              <Download />
              Component costs · CSV
            </button>
          </div>
        </Modal>
      )}
      {current === 'agents' && (
        <Modal large title="Design agents" close={close}>
          <Generator s={s} c={c} existing open={restore} />
        </Modal>
      )}
      {current === 'generate' && (
        <Modal large title="New design" close={close}>
          <Generator s={s} c={c} open={restore} />
        </Modal>
      )}
      {current === 'help' && (
        <Modal title="About Forma" close={close}>
          <p>
            Forma is a local AI architecture simulator for enterprise design workshops. Start with a
            scenario, open its brief, then select any component to inspect its load and cost.
          </p>
          <h3>Try a failure</h3>
          <p>
            Inject a model outage, run a simulation, then enable standby failover under Advanced settings.
            Compare the new cost with the original baseline.
          </p>
          <h3>What the numbers mean</h3>
          <p>
            Peak demand is users × daily requests × load × peak factor ÷ 86,400. The estimate combines 30
            days of offered traffic with illustrative component rates. P95 is a latency approximation.
            Charts show responses to 48 sample loads. The simulation sends no external traffic.
          </p>
          <h3>Build a new design</h3>
          <p>
            The local planner ranks combinations using the simulator.{' '}
            {import.meta.env.MODE === 'pages'
              ? 'This GitHub Pages edition runs entirely in your browser. Your brief stays on this device.'
              : 'Live agent mode, when configured on the server, sends your brief, constraints and selected scenario context to the configured model on explicit submission.'}{' '}
            Review all generated content.
          </p>
          <h3>Before a client review</h3>
          <p>
            Validate cloud services, rates and quotas for the selected region. Example models may use
            external endpoints. Sign-off, identity integration and actual load tests happen outside this
            studio. Use synthetic data only. Drafts, personal paths and snapshots are stored locally.
          </p>
          {import.meta.env.MODE === 'pages' && (
            <>
              <h3>Companion studio</h3>
              <p>
                Open <a href="./rush-hour/">Rush Hour</a> for transit-map discrete-event queueing, 163
                scenarios, multi-cloud Terraform exports and on-call incident drills.
              </p>
            </>
          )}
        </Modal>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
