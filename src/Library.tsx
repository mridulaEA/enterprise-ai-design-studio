import { useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Boxes,
  BrainCircuit,
  Check,
  CircleCheck,
  FileUp,
  ListFilter,
  Map as MapIcon,
  Network,
  PenTool,
  RotateCcw,
  Search,
  SearchCheck,
  X,
} from 'lucide-react'
import { scenarios, type Scenario } from './catalog'
import { workshopFor } from './workshops'
import './library.css'

const families = {
  RAG: [SearchCheck, '#36b7a3'],
  Agents: [Network, '#9981fc'],
  ML: [BrainCircuit, '#569dee'],
  Multimodal: [AudioLines, '#e88a5f'],
  Platform: [Boxes, '#d19d35'],
  'Generative AI': [PenTool, '#e97aa2'],
} as const
const topics = Object.keys(families)
const industries = [...new Set(scenarios.map((s) => s.industry))].sort()
const levels = ['Foundation', 'Intermediate', 'Advanced']
const statuses = ['Not started', 'In progress', 'Walkthrough complete', 'All challenges passed']
const studio = (s: Scenario) => '#/studio/' + s.id

function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem('forma-1:' + key) ?? 'null')
  } catch {
    return null
  }
}

function progressFor(s: Scenario) {
  const draft = read('draft:' + s.id)
  const steps = draft?.achieved
  const count = Array.isArray(steps) ? [0, 1, 2, 3, 4].filter((i) => steps.includes(i)).length : 0
  const done = read('completed:' + s.id) === true
  const started = done || count > 0 || read('step:' + s.id) > 0
  return { count, done, started }
}

function Select({
  label,
  value,
  options,
  update,
}: {
  label: string
  value: string
  options: string[]
  update: (value: string) => void
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => update(e.target.value)}>
      {options.map((opt) => (
        <option key={opt}>{opt}</option>
      ))}
    </select>
  )
}

function Card({ s, progress }: { s: Scenario; progress: ReturnType<typeof progressFor> }) {
  const [Icon, tone] = families[s.family]
  return (
    <article className="panel lib-card">
      <div className="lib-tagline">
        <span className="lib-tile" style={{ color: tone }}>
          <Icon />
        </span>
        <span>{s.family}</span>
        <span className="lib-mute">{s.level}</span>
        {progress.done && <CircleCheck className="lib-complete" aria-label="Walkthrough complete" />}
      </div>
      <div className="lib-info">
        <small>{s.industry}</small>
        <h2>
          <a href={studio(s) + '/brief'}>{s.title}</a>
        </h2>
        <p>{s.brief}</p>
      </div>
      {progress.started && (
        <div className="lib-progress">
          {progress.done ? 'Walkthrough complete' : 'In progress'} · {progress.count}/5 challenges
        </div>
      )}
      <div className="lib-actions">
        <a href={studio(s) + '/brief'}>
          View brief <ArrowUpRight />
        </a>
        <a href={'#/lab/' + s.id}>Simulate</a>
        <a href={studio(s)}>
          {progress.started ? 'Resume' : 'Open studio'} <ArrowRight />
        </a>
      </div>
    </article>
  )
}

// Only terms in our curated catalog or these equivalence groups affect the score.
const equivalents = [
  'rag retrieval embeddings embedding vector faiss chroma chromadb pinecone retriever',
  'ml sklearn scikit xgboost classifier classification prediction predict regression lightgbm randomforestclassifier',
  'generative generation gpt openai llm anthropic gemini completion',
  'agents agent agentic langgraph autogen crewai tools',
  'multimodal vision images image opencv cv2 yolo audio speech',
  'platform infrastructure observability monitoring gateway',
  'invoice invoices payable payments receipt receipts',
  'documents document doc docs',
  'hr leave vacation absence',
  'risk fraud suspicious',
  'chat chatbot bot',
  'cost spend budget finops',
  'pdf pypdf pymupdf',
  'policy policies',
  'support helpdesk',
  'recommendation recommender recommendations personalized',
  'churn retention cancellation',
  'forecast forecasts forecasting demand',
  'security alerts alert siem',
  'code coding patch',
  'health healthcare medical clinical',
  'bank banking banks',
  'customer customers',
  'maintenance predictive downtime',
  'translation translate multilingual',
].map((group) => group.split(' '))
const ignore = new Set(
  'a an the is and with use using that this for from on to my i want in of or can it as when our into each at how we ai new build data model import service test notebook python jupyter training app application user users example file files'.split(
    ' ',
  ),
)
const words = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter((w) => w.length > 1 && !ignore.has(w)),
  )
const synonyms: Record<string, string> = {
  knowledge: 'policy policies employee handbook procedures documentation',
  contact: 'call center speech telephone customer support',
  maintenance: 'predictive machinery repairs downtime',
  churn: 'subscription cancellations churn customer attrition',
  ranking: 'ecommerce recommender personalized storefront',
  finops: 'expenses pricing spend',
  valuation: 'laptop price regression hardware pricing',
  quality: 'machine vision defects product inspection',
  imaging: 'radiology xray x-ray medical scans',
}
const buildIndex = () =>
  scenarios.map((s) => ({
    s,
    title: words(s.title),
    fields: words([s.family, s.industry, s.source, s.action, s.reference, synonyms[s.id]].join(' ')),
    content: words([s.brief, ...s.stages].join(' ')),
  }))

function match(input: string) {
  const terms = words(input)
  const related = new Set(equivalents.filter((group) => group.some((t) => terms.has(t))).flat())
  // Iterate over the bounded catalog vocabulary even for large notebooks.
  return buildIndex()
    .map(({ s, title, fields, content }) => {
      let score = 0
      const reasons: string[] = []
      for (const word of new Set([...title, ...fields, ...content])) {
        const weight = terms.has(word) ? 3 : related.has(word) ? 1 : 0
        if (!weight) continue
        score += weight * (title.has(word) ? 5 : fields.has(word) ? 3 : 1)
        reasons.push(word)
      }
      return { s, score, reasons: reasons.slice(0, 4) }
    })
    .filter((item) => item.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}

async function notebookMatches(file: File) {
  if (!/\.ipynb$/i.test(file.name) || file.size > 5 * 1024 * 1024)
    throw Error('Select an .ipynb file up to 5 MB.')
  const notebook = JSON.parse(await file.text())
  if (!Array.isArray(notebook?.cells)) throw Error()
  const source = notebook.cells
    .map((cell: { cell_type: string; source: string | string[] }) => {
      if (cell.cell_type !== 'code' && cell.cell_type !== 'markdown') return ''
      if (typeof cell.source === 'string') return cell.source
      if (Array.isArray(cell.source) && cell.source.every((line) => typeof line === 'string'))
        return cell.source.join('')
      throw Error()
    })
    .join('\n')
  return match(source)
}

function Matcher() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<ReturnType<typeof match> | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  async function readFile(file: File) {
    setPending(true)
    setResults(null)
    setInput('')
    setError('')
    try {
      setResults(await notebookMatches(file))
    } catch {
      setError('Choose a valid .ipynb notebook up to 5 MB with a cells array.')
    } finally {
      setPending(false)
    }
  }
  return (
    <section id="lib-matcher" className="panel lib-matcher">
      <div>
        <h2>Find a starting architecture</h2>
        <p>
          Describe your workflow or select a Jupyter notebook. A local keyword matcher ranks existing
          scenarios. It reads code and Markdown cells, skips outputs and never uploads, runs or saves the
          notebook.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setError('')
            setResults(match(input))
          }}
        >
          <textarea
            aria-label="Describe your use case"
            maxLength={2000}
            placeholder="Example — Check supplier invoices against purchase orders before payment approval."
            rows={3}
            value={input}
            disabled={pending}
            onChange={(e) => {
              setInput(e.target.value)
              setResults(null)
              setError('')
            }}
          />
          <div className="lib-buttons">
            <button className="primary" disabled={!input.trim() || pending}>
              Find matches <ArrowRight />
            </button>
            <input
              hidden
              type="file"
              ref={fileRef}
              accept=".ipynb"
              aria-label="Notebook"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void readFile(file)
              }}
            />
            <button
              className="outline"
              type="button"
              disabled={pending}
              onClick={() => fileRef.current?.click()}
            >
              <FileUp /> Select .ipynb
            </button>
          </div>
        </form>
      </div>
      <div className="lib-results" aria-live="polite">
        {error ? (
          <p role="alert">{error}</p>
        ) : pending ? (
          <p>Reading cells locally…</p>
        ) : results === null ? (
          <>
            <SearchCheck />
            <h3>Scenario matches</h3>
            <p>
              Include the industry, task and type of input. Use synthetic examples without client data or
              secrets.
            </p>
          </>
        ) : !results.length ? (
          <p>No matching terms found. Try a specific task, such as demand forecasting or invoice review.</p>
        ) : (
          results.map(({ s, reasons }, i) => (
            <a href={studio(s) + '/brief'} key={s.id}>
              <b>{i + 1}</b>
              <span>
                {s.title}
                <small>Related terms · {reasons.join(', ')}</small>
              </span>
              <ArrowRight />
            </a>
          ))
        )}
      </div>
    </section>
  )
}

const defaults = {
  family: 'All',
  industry: 'All industries',
  level: 'All levels',
  status: 'All progress',
  search: '',
}

export function Library() {
  const [filters, setFilters] = useState(defaults)
  const [matcher, toggle] = useState(false)
  const { family, industry, level, status, search } = filters
  const progress = useMemo(() => new Map(scenarios.map((s) => [s.id, progressFor(s)])), [])
  const [scope, selectScope] = useState('All designs')
  const visible = scenarios.filter((s) => {
    if (scope === 'Reference topics' && !s.reference) return false
    if (scope === 'Enterprise additions' && (s.reference || s.id.startsWith('custom-'))) return false
    if (scope === 'Incident workshops' && !workshopFor(s)) return false
    if (scope === 'My scenarios' && !s.id.startsWith('custom-')) return false
    const { count, done, started } = progress.get(s.id)!
    const matches = [!started, started && !done, done, count === 5]
    const corpus = [s.title, s.brief, s.family, s.source, s.action, s.industry, s.reference]
      .join(' ')
      .toLowerCase()
    return (
      (family === defaults.family || family === s.family) &&
      (industry === defaults.industry || industry === s.industry) &&
      (level === defaults.level || level === s.level) &&
      (status === defaults.status || matches[statuses.indexOf(status)]) &&
      search
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((term) => corpus.includes(term))
    )
  })
  return (
    <main className="lib">
      <div className="lib-title">
        <div>
          <h1>Scenario library</h1>
          <p>
            {scenarios.length} working designs across {industries.length} industries and domains
          </p>
        </div>
        <div className="lib-buttons">
          <a className="outline" href="#/path">
            <MapIcon /> Learning path
          </a>
          <button
            className="primary"
            aria-expanded={matcher}
            aria-controls="lib-matcher"
            onClick={() => toggle(!matcher)}
          >
            {matcher ? (
              <>
                <X /> Close matcher
              </>
            ) : (
              <>
                <SearchCheck /> Match a scenario
              </>
            )}
          </button>
        </div>
      </div>
      {matcher && <Matcher />}
      <div className="lib-bar">
        <label className="lib-search">
          <Search />
          <input
            type="search"
            value={search}
            placeholder="Search scenarios"
            aria-label="Search scenarios"
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </label>
        <Select
          label="Industry"
          value={industry}
          options={[defaults.industry, ...industries]}
          update={(industry) => setFilters({ ...filters, industry })}
        />
        <Select
          label="Level"
          value={level}
          options={[defaults.level, ...levels]}
          update={(level) => setFilters({ ...filters, level })}
        />
        <Select
          label="Progress"
          value={status}
          options={[defaults.status, ...statuses]}
          update={(status) => setFilters({ ...filters, status })}
        />
      </div>
      <div className="lib-group" role="group" aria-label="Architecture family">
        {[defaults.family, ...topics].map((name) => (
          <button
            key={name}
            aria-pressed={family === name}
            onClick={() => setFilters({ ...filters, family: name })}
          >
            {name}
          </button>
        ))}
        <select
          className="scope"
          aria-label="Catalog"
          value={scope}
          onChange={(e) => selectScope(e.target.value)}
        >
          {[
            'All designs',
            'Reference topics',
            'Enterprise additions',
            'Incident workshops',
            'My scenarios',
          ].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <span role="status">
          {visible.length} of {scenarios.length}
        </span>
        {(filters !== defaults || scope !== 'All designs') && (
          <button
            className="lib-reset"
            onClick={() => {
              setFilters(defaults)
              selectScope('All designs')
            }}
          >
            Clear filters <X />
          </button>
        )}
      </div>
      {scope === 'Incident workshops' && (
        <p className="lib-mute">
          Select Simulate, open Observability and run the suggested outage. Compare affected requests and
          check the recovery instructions before restoring the component.
        </p>
      )}
      {visible.length ? (
        <div className="lib-grid">
          {visible.map((s) => (
            <Card key={s.id} s={s} progress={progress.get(s.id)!} />
          ))}
        </div>
      ) : (
        <div className="lib-empty panel">
          <ListFilter />
          <h2>No scenarios found</h2>
          <p>Try another search term or clear the filters.</p>
          <button
            className="outline"
            onClick={() => {
              setFilters(defaults)
              selectScope('All designs')
            }}
          >
            Clear all filters
          </button>
        </div>
      )}
    </main>
  )
}

const intents: Record<string, string[]> = {
  'Learn the basics': ['starter', 'leave', 'pdf', 'lectures', 'valuation', 'knowledge'],
  'Design an application': [
    'knowledge',
    'commerce',
    'analytics',
    'travel',
    'claims',
    'supply',
    'reception',
  ],
  'Run a shared platform': ['model-ops', 'serving', 'failover', 'tuning', 'prompts', 'data-quality'],
  'Lead an architecture review': ['compliance', 'banking', 'credit', 'security', 'procurement', 'invoices'],
}
const priorities: Record<string, string[]> = {
  'Balanced practice': [],
  'Performance and scale': [
    'fraud',
    'ranking',
    'quality',
    'clicks',
    'airline',
    'serving',
    'pages',
    'contact',
  ],
  'Privacy and governance': [
    'knowledge',
    'credit',
    'banking',
    'security',
    'widget',
    'claims',
    'compliance',
    'invoices',
  ],
  'Cost management': ['finops', 'airline', 'tuning', 'writing', 'serving', 'digest'],
  'Operational resilience': [
    'failover',
    'on-call',
    'model-ops',
    'data-quality',
    'pages',
    'minutes',
    'portals',
  ],
}
const questions = {
  Intent: Object.keys(intents),
  Topic: ['All topics', ...topics],
  Experience: levels,
  Priority: Object.keys(priorities),
  Industry: [defaults.industry, ...industries],
  Length: ['3 scenarios', '5 scenarios', '8 scenarios', '12 scenarios'],
}
type Answers = Record<keyof typeof questions, string>
const questionKeys = Object.keys(questions) as (keyof Answers)[]
const planDefaults: Answers = {
  Intent: 'Learn the basics',
  Topic: 'All topics',
  Experience: 'Foundation',
  Priority: 'Balanced practice',
  Industry: defaults.industry,
  Length: '5 scenarios',
}

function restorePlan() {
  const saved = read('path')
  const answers = { ...planDefaults }
  for (const key of questionKeys) {
    if (questions[key].includes(saved?.[key])) answers[key] = saved[key]
  }
  return answers
}

function sequence(plan: Answers) {
  // Keep completed steps in place so the path remains stable as learners progress.
  return scenarios
    .map((s) => {
      const difficulty = levels.indexOf(s.level)
      const distance = Math.abs(levels.indexOf(plan.Experience) - difficulty)
      const score =
        (s.family === plan.Topic ? 12 : 0) +
        (s.industry === plan.Industry ? 10 : 0) +
        (priorities[plan.Priority].includes(s.id) ? 7 : 0) +
        (intents[plan.Intent].includes(s.id) ? 5 : 0) +
        (distance === 0 ? 5 : distance === 1 ? 2 : 0)
      return { s, score, difficulty }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, parseInt(plan.Length, 10))
    .sort((a, b) => a.difficulty - b.difficulty)
    .map(({ s }) => ({ s, ...progressFor(s) }))
}

export function Path() {
  const [plan, setPlan] = useState(restorePlan)
  const [saveError, warn] = useState(false)
  function update(next: Answers) {
    setPlan(next)
    try {
      localStorage.setItem('forma-1:path', JSON.stringify(next))
      warn(false)
    } catch {
      warn(true)
    }
  }
  const items = sequence(plan)
  const completed = items.filter((item) => item.done).length
  const next = items.find((item) => !item.done)
  return (
    <main className="lib">
      <div className="lib-title">
        <div>
          <h1>Learning path</h1>
          <p>Build your own sequence of enterprise design walkthroughs.</p>
        </div>
        <a className="outline" href="#/scenarios">
          <Boxes /> Browse scenarios
        </a>
      </div>
      <div className="lib-path">
        <section className="lib-prefs panel">
          <div className="lib-heading">
            <h2>Your preferences</h2>
            <button className="ghost" onClick={() => update(planDefaults)}>
              <RotateCcw /> Reset
            </button>
          </div>
          <p>
            Topic and industry carry the most weight. Related cases fill any remaining places, ordered from
            simpler to more advanced designs.
          </p>
          <div className="lib-fields">
            {questionKeys.map((key) => (
              <label key={key}>
                {key}
                <Select
                  label={key}
                  value={plan[key]}
                  options={questions[key]}
                  update={(value) => update({ ...plan, [key]: value })}
                />
              </label>
            ))}
          </div>
          <small>
            {saveError
              ? 'This browser could not save your preferences.'
              : 'Preferences and progress stay in this browser. Reset keeps completed walkthroughs.'}
          </small>
        </section>
        <section className="lib-sequence">
          <div className="panel lib-summary">
            <div className="lib-heading">
              <div role="status">
                <small>Walkthrough progress</small>
                <h2>
                  {completed} of {items.length} complete
                </h2>
              </div>
              {next ? (
                <a className="primary" href={studio(next.s) + '/build'}>
                  {completed || next.started ? 'Continue path' : 'Start path'} <ArrowRight />
                </a>
              ) : (
                <a href="#/scenarios" className="outline">
                  Find more <ArrowRight />
                </a>
              )}
            </div>
            <div className="lib-meter" aria-hidden="true">
              <div style={{ width: (completed / items.length) * 100 + '%' }} />
            </div>
            <p>
              {next
                ? 'Finish the fourth step in each walkthrough to mark it complete. Practice challenges are tracked separately.'
                : 'Every walkthrough in this path is complete. Open the studio to work on any remaining challenges.'}
            </p>
          </div>
          <ol>
            {items.map(({ s, done, count }, i) => (
              <li key={s.id} className={'panel lib-step' + (next?.s === s ? ' lib-next' : '')}>
                <span className={'lib-number' + (done ? ' lib-finished' : '')}>
                  {done ? <Check aria-label="Complete" /> : i + 1}
                </span>
                <div>
                  <small>
                    {s.family} · {s.level} · {s.industry}
                  </small>
                  <h2>
                    <a href={studio(s) + '/brief'}>{s.title}</a>
                  </h2>
                  <p>{s.brief}</p>
                  <div className="lib-actions">
                    <a href={studio(s) + '/build'}>
                      <BookOpen /> {done ? 'Review walkthrough' : 'Walkthrough'}
                    </a>
                    <a href={studio(s)}>
                      Studio · {count}/5 challenges <ArrowRight />
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  )
}
