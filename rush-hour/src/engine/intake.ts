import { conclude, readCode, type CodeReading, type Piece, type Smell } from './codeimport.ts'
import type { Assessment } from './model.ts'
import type { Doc, Entry } from './reader.ts'
import type { Kind, Target } from './types.ts'

/* ------------------------------ From a brief ------------------------------ */
/**
 * Pulls the requirements out of a long document, and later checks which part of a design answers each one.
 * It looks for the words people use when they mean “you have to”. It does not understand the document.
 */
export type Topic = 'speed' | 'volume' | 'uptime' | 'privacy' | 'access' | 'people' | 'action' | 'quality' | 'record' | 'cost' | 'openness' | 'join' | 'language' | 'other'
export const TOPICS: Record<Topic, string> = {
  speed: 'How fast', volume: 'How much', uptime: 'Staying up', privacy: 'Private data', access: 'Who may see what', people: 'A person decides', action: 'What it does', quality: 'Right answers', record: 'Keeping records', cost: 'Money', openness: 'Being open', join: 'Other systems', language: 'Languages', other: 'Something else',
}
export interface Ask { id: string; text: string; page: number; topic: Topic; must: boolean }
const ABOUT: [Topic, RegExp][] = [
  ['openness', /\b(told|informed?|disclos\w+|aware|made clear)\b.{0,60}\b(AI|machine|bot|automated|artificial)|\b(wcag|accessib\w+|screen[- ]reader)\b/i],
  ['uptime', /\b(availab\w+|uptime|downtime|disaster|recover\w*|fail[- ]?over|outages?|keep (working|running)|RTO|RPO|business continuity|resilien\w+|back[- ]?up)\b|\b99[.,]\d+\s*%/i],
  ['speed', /\b(within|under|less than|no more than|maximum of|up to)\s+\d+(\.\d+)?\s*(ms|milliseconds?|s|secs?|seconds?|minutes?)\b|\b(response time|latency|real[- ]time|fast)\b/i],
  ['cost', /\b(costs?|budget|pric\w+|spend\w*|fees?)\b.*?([€£$]|\d)/i],
  ['volume', /\b\d[\d,.]*\s*(k|thousand|million|m)?\s+(\w+\s+){0,3}(per|a|each|every)\s+(second|minute|hour|day|week|month|year)\b|\b(concurrent|simultaneous|peak load|scale to|throughput)\b/i],
  ['record', /\b(audit|logs?|logged|traceab\w+|record (of|every|all)|evidence|history of|retain|retention)\b/i],
  ['privacy', /\b(personal data|GDPR|HIPAA|privacy|confidential|encrypt\w*|anonymi[sz]\w*|data (must|shall|should) (stay|remain)|residen\w+|stored in|delete[ds]?|PCI|sensitive)\b/i],
  ['access', /\b(access|permission\w*|roles?|sign[- ]?(on|in)|SSO|authenticat\w+|authori[sz]\w+|only see|entitle\w*|multi[- ]factor|identity)\b/i],
  ['people', /\b(approv\w+|human|a person|review(ed|er)?|escalat\w+|hand(ed)? over|manual(ly)? check|sign[- ]?off|supervis\w+)\b/i],
  ['quality', /\b(accura\w+|correct\w*|sources?|cit(e|ed|ation)\w*|hallucinat\w*|quality|evaluat\w+|tested|error rate|precision|grounded|based on|refer(s|ences?)? to)\b/i],
  ['cost', /\b(cost|budget|price|pricing|licen[cs]e fee|spend|€|£|\$\s?\d)/i],
  ['language', /\b(languages?|multilingual|translat\w+|english|german|french|spanish|turkish|arabic|hindi|chinese|japanese|dutch|italian|portuguese|polish)\b/i],
  ['join', /\b(integrat\w+|connect\w*|interface|API|SAP|Salesforce|ServiceNow|Workday|Guidewire|SharePoint|Dynamics|CRM|ERP|system of record|export to|import from)\b/i],
  ['action', /\b(creat\w+|updat\w+|submit\w*|book\w*|send\w*|process\w*|refund\w*|cancel\w*|answer\w*|summari[sz]\w+|extract\w*|classif\w+|draft\w*|generat\w+|search\w*|transcri\w+|recommend\w*|help\w*)\b/i],
]
const DUTY = /\b(must|shall|has to|have to|is required|are required|required to|mandatory|is not allowed|may only|will be able to)\b/i, WISH = /\b(should|needs? to|expected to|ideally|preferabl\w+|we (want|would like|need)|nice to have|could)\b/i
const ID = /^\W*((?:[A-Z]{1,5}[-_ ]?)?\d+(?:\.\d+)*|[A-Z]{1,5}[-_ ]?\d+)[.:)]?\s+/

/** Puts lines that were broken by the page width back together, and keeps one item on each line. */
function join(text: string): string[] {
  const out: string[] = []; let parts: string[] = [], size = 0
  const close = () => { if (parts.length) out.push(parts.join(' ')); parts = []; size = 0 }
  for (const raw of text.split('\n')) {
    const line = raw.trim(), last = parts[parts.length - 1]
    if (!line) { close(); continue }
    const item = /^([•▪◦‣–*-]\s|#|\(?[a-z0-9]{1,3}[.)]\s|[A-Z]{1,5}[-_]\d)/.test(line)
    // Nothing that long is one paragraph, so it is not glued together any further.
    if (last === undefined || item || size > 4000 || /[.!?:;]$/.test(last) || (size <= 45 && !/^[a-z(]/.test(line))) { close(); parts = [line]; size = line.length; continue }
    if (last.endsWith('-') && /^[a-z]/.test(line)) parts[parts.length - 1] = last.slice(0, -1) + line; else parts.push(line)
    size += line.length + 1
  }
  close()
  return out
}
const sentences = (line: string) => line.split(/(?<=(?:[a-z0-9%)”"]|[A-Z]{2})[.!?])\s+(?=[A-Z“"])/)

const BULLET = /^[•▪◦‣–*#-]+\s*/
/** The most requirements taken from one document. */
export const MOST = 400
/** One line of a document, as the requirements in it. A line with a number of its own is one requirement, however many sentences it has. */
function inLine(line: string): { id: string; text: string; must: boolean }[] {
  const named = ID.exec(line), coded = !!named && /[A-Z]/.test(named[1]!), rest = line.replace(BULLET, '').replace(ID, '').trim()
  return (coded && rest.length <= 420 ? [rest] : sentences(rest)).flatMap((part, i) => {
    const text = part.replace(BULLET, '').trim(), must = DUTY.test(text), wish = WISH.test(text), heading = !coded && text.length < 44 && !/[.;:!?]$/.test(text)
    return text.length < 18 || text.length > 420 || heading || (!must && !wish && !coded) ? [] : [{ id: coded && !i ? named![1]!.replace(/\s/, '-') : '', text, must: must || (coded && !wish) }]
  })
}
export function asks(doc: Doc): Ask[] {
  const out: Ask[] = [], seen = new Set<string>(), ids = new Set<string>()
  for (const p of doc.pages) for (const line of join(p.text)) for (const x of inLine(line)) {
    const key = x.text.toLowerCase().replace(/\W+/g, ' ')
    if (seen.has(key) || out.length >= MOST) continue
    seen.add(key)
    out.push({ ...x, page: p.n, topic: ABOUT.find(([, r]) => r.test(x.text))?.[0] ?? 'other' })
  }
  // Lines the document left without a number get one that cannot be mistaken for the document’s own.
  const letter = out.some((x) => x.id) ? 'N' : 'R'
  let n = 0
  return out.map((x) => { let id = x.id || `${letter}${++n}`; while (ids.has(id)) id += '′'; ids.add(id); return { ...x, id } })
}
/** The sentences most likely to hold facts a design needs, in their own order and short enough to read through. */
export function gist(doc: Doc, most = 14000): string {
  const all = doc.pages.flatMap((p) => join(p.text)).flatMap(sentences).map((t) => t.replace(/^[•▪◦‣–*#-]+\s*/, '').trim()).filter((t) => t.length > 12)
  const worth = (t: string, i: number) => (i < 14 ? 6 : 0) + (/\d/.test(t) ? 2 : 0) + (/\b(per|a|each|every) (second|minute|hour|day|week|month|year)\b/i.test(t) ? 4 : 0) + (DUTY.test(t) ? 3 : WISH.test(t) ? 2 : 0) + (/\b(users?|customers?|employees?|patients?|staff|calls?|requests?|documents?)\b/i.test(t) ? 1 : 0) + (/\b(assistant|agent|chatbot|AI|model|automat\w+|search|system)\b/i.test(t) ? 1 : 0) + (/\b(AWS|Azure|Google Cloud|on-?prem\w*|GDPR|HIPAA|EU|Europe)\b/.test(t) ? 2 : 0)
  const ranked = all.map((t, i) => ({ t, i, w: worth(t, i) })).sort((a, b) => b.w - a.w || a.i - b.i), keep: typeof ranked = []
  let size = 0
  for (const x of ranked) { if (x.w < 2 || size + x.t.length > most) continue; keep.push(x); size += x.t.length + 1 }
  return keep.sort((a, b) => a.i - b.i).map((x) => (/[.!?:]$/.test(x.t) ? x.t : `${x.t}.`)).join('\n')
}

/** A limit on running costs, as an amount for one month. Currencies are close enough for a first look. */
export function monthly(text: string): number | undefined {
  if (!/\b(month|year|annual|running)/i.test(text)) return undefined
  const m = /(\d[\d,.]*)\s*(k|thousand|m|million)?\b/i.exec(text.replace(/\d+(\.\d+)?\s*%/g, ''))
  if (!m) return undefined
  const plain = Number(m[1]!.replace(/[,.](?=\d{3}\b)/g, '').replace(/[.,]$/, '').replace(',', '.')), size = m[2] ? (/^(k|t)/i.test(m[2]) ? 1e3 : 1e6) : 1, amount = plain * size * (/\b(a|per|each) year|annual/i.test(text) ? 1 / 12 : 1)
  return amount > 50 ? amount : undefined
}

export type Met = 'yes' | 'part' | 'no' | 'ask'
export interface Answer { ask: Ask; met: Met; by: string }
/** Which part of the design answers each requirement. Where no part can, it says who has to. */
export function answers(list: Ask[], a: Assessment, last?: { requests: number; p95: number }): Answer[] {
  const parts = [...a.parts.values()], name = (...k: Kind[]) => parts.find((p) => k.includes(p.kind))?.name, k = a.design.knobs, s = a.scenario
  const from = (found: string | undefined, yes: string, no: string, met: Met = 'yes'): [Met, string] => (found ? [met, `${found}. ${yes}`] : ['no', no])
  // A run in which nothing arrived proves nothing.
  const run = last?.requests ? last : undefined, fast = (run ?? a.latency).p95 <= s.slo.p95, say = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`, upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
  const money = (t: string): [Met, string] => {
    const now = `The technology costs about ${say(a.tech)} a month today`, people = a.people > 1 ? `The people who review cost ${say(a.people)} on top.` : '', limit = monthly(t)
    if (limit) return a.total <= limit ? ['yes', `${now}. ${people}`.trim()] : a.tech <= limit ? ['part', `${now}, which fits. ${people}`] : ['no', `${now}. ${people}`.trim()]
    return from(name('modelgw'), `It holds the budget. ${now}.`, `${now}, and nothing in the design holds a budget.`)
  }
  return list.map((x): Answer => {
    const t = x.text
    const [met, by]: [Met, string] = (() => {
      switch (x.topic) {
        case 'speed': return fast ? run ? ['yes', `The run finishes 95 in 100 within the goal of ${s.slo.p95} seconds. Check that this is the number the brief means.`] : ['part', `By the estimate, 95 in 100 finish within the goal of ${s.slo.p95} seconds. No run has shown it yet.`] : ['no', run ? 'The last run was slower than the goal.' : 'The estimate is slower than the goal.']
        case 'volume': return a.breaksAt >= 1.2 ? ['yes', `It is sized for ${a.work.perDay.toLocaleString('en-US')} a day, with room for ${a.breaksAt > 99 ? 'far more' : `${+a.breaksAt.toPrecision(2)} times that`}.`] : ['no', 'The first limit is already too close.']
        case 'uptime': return k.spare || k.routes > 1 ? ['yes', k.spare ? 'A second model vendor is ready.' : 'The model is reachable in a second region.'] : ['part', 'Most parts restart by themselves, but there is one route to the model.']
        case 'privacy': return k.regional || parts.every((p) => p.kind !== 'model' || p.product.model?.selfHosted) ? from(name('guard') ?? name('secrets') ?? name('identity'), 'Model calls stay in your region.', 'Nothing in the design protects personal data.') : from(name('guard'), 'But model calls may be answered in another region.', 'Nothing in the design looks for personal data.', 'part')
        case 'access': return from(name('identity'), name('policy') ? 'A policy check decides what each person may do.' : 'Search is filtered by who is asking.', 'Nobody is signed in.')
        case 'people': return from(name('approval'), `${Math.round(k.reviewShare * 1000) / 10}% of cases go to a person. Check which ones.`, 'Nobody reviews anything in this design.')
        case 'quality': if (/\b(sources?|cit(e|ed|es|ations?)|clause|based on|refer)/i.test(t)) return from(name('vector', 'graph', 'warehouse'), name('evals') ? 'Answers are built from it, and tests check that each one names its source.' : 'Answers are built from it, but nothing checks that they name their source.', 'Nothing gives the model a source to name.', name('evals') ? 'yes' : 'part')
          return from(name('evals'), `${name('vector', 'graph', 'warehouse') ? 'Answers are built from your own material, and' : 'Results'} are tested before each release.`.replace('and are', 'and they are'), 'There are no tests in this design.')
        case 'record': return from(name('trace', 'monitor'), /year|month/i.test(t) ? 'Set how long records are kept to match.' : 'Prompts, sources and answers are kept together.', 'Nothing records what happened.')
        case 'cost': return money(t)
        case 'join': { const sys = s.systems.find((y) => t.toLowerCase().includes(y.toLowerCase())); return from(name('tools', 'external'), sys ? `${upper(sys)} is reached through named tools.` : 'Systems are reached through named tools.', 'The design does not reach other systems yet.', sys ? 'yes' : 'part') }
        case 'language': return from(name('evals'), 'Test each language on its own. An average hides the weak ones.', 'Nothing tests the languages separately.', 'part')
        case 'openness': return ['ask', 'A promise, not a part. Confirm it under Safeguards.']
        case 'action': if (/\b(twice|duplicat\w*|only once|exactly once|more than once)\b/i.test(t)) return k.idempotent ? ['yes', 'Every action carries its own number, so a repeat does nothing.'] : k.checkFirst ? ['yes', 'Before it tries again, it looks up whether the action happened.'] : ['no', 'When an answer gets lost, the action is sent again. Give every action its own number, under Fix.']
          return from(name('tools') ?? name('policy') ?? name('model'), name('tools') ? 'Each action is a named tool with its own limits.' : 'The model does this from your own material.', 'Nothing in the design does this.')
        default: return ['ask', 'No part answers this by itself. Someone has to decide.']
      }
    })()
    return { ask: x, met, by }
  })
}

/* ------------------------------ From a repository ------------------------------ */
export interface Found { path: string }
export interface RepoReading extends Omit<CodeReading, 'pieces' | 'smells'> {
  name: string; about: string; files: number; read: number; skipped: number; languages: [string, number][]
  pieces: (Piece & Found & { files: number; sure: boolean })[]; smells: (Smell & Found)[]
  target?: Target; clues: string[]
  /** False when no AI library is imported anywhere, so the parts are only matched by name. */
  sure: boolean
}
export const SKIP = /(^|\/)(node_modules|\.git|dist|build|out|vendor|third_party|\.venv|venv|env|__pycache__|\.next|\.terraform|coverage|site-packages|target|bin|obj|\.idea|\.vscode)\//
const LANG: Record<string, string> = { py: 'Python', ipynb: 'Notebook', ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', java: 'Java', kt: 'Kotlin', go: 'Go', rs: 'Rust', cs: 'C#', rb: 'Ruby', php: 'PHP', scala: 'Scala', tf: 'Terraform', bicep: 'Bicep', yaml: 'YAML', yml: 'YAML', toml: 'TOML', sql: 'SQL', sh: 'Shell' }
const EXTRA = /(^|\/)(dockerfile|requirements[\w-]*\.txt|package\.json|pyproject\.toml|go\.mod|readme\.md|docker-compose\.ya?ml)$/i
const extOf = (p: string) => /\.([a-z0-9]+)$/i.exec(p)?.[1]?.toLowerCase() ?? ''
/** Worth reading, and where it goes in the line. Code that talks to a model usually sits near the top. */
export const wanted = (path: string, size: number) => !SKIP.test(path) && size > 0 && size < 1_500_000 && !/\.(min|bundle|lock)\.|package-lock|\.d\.ts$|\.map$/.test(path) && (!!LANG[extOf(path)] || EXTRA.test(path))
/** A line that brings something in or sets it up, rather than one that only mentions it. */
const USED = /^\s*(import|from|using|use|require|include)\b|\brequire\(|\bimport\(|^\s*["']?@?[\w./-]+["']?\s*(:\s*["'][\^~>=]*\d|[=<>~!]=)|^\s*["'][\w.\[\]-]+\s*[=<>~!]=|^\s*(resource|module|data|provider)\s+"|\bnew [A-Z]\w+\(|=\s*[\w.]+\(/
/** A list of what is installed. The code that uses it is better evidence. */
const MANIFEST = /(^|\/)(requirements[\w-]*\.txt|package\.json|pyproject\.toml|go\.mod)$/i
const MOST_FILES = 900, MOST_TEXT = 12_000_000
/** The files worth reading, most telling first. */
export function inOrder<T extends { path: string; size: number }>(list: T[], most = MOST_FILES): T[] {
  // The name of the folder everything sits in says nothing, even when it is “build”.
  const top = list[0]?.path.split('/')[0] ?? '', cut = list.length > 1 && list.every((f) => f.path.startsWith(`${top}/`)) ? top.length + 1 : 0
  return list.filter((f) => wanted(f.path.slice(cut), f.size)).sort((a, b) => Number(EXTRA.test(b.path)) - Number(EXTRA.test(a.path)) || a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path)).slice(0, most)
}
/** Takes files from a folder or a zip, leaves out what is generated or copied in, and reads the rest. */
export async function gather(list: Entry[], most = MOST_FILES): Promise<{ files: { path: string; text: string }[]; skipped: number }> {
  const files: { path: string; text: string }[] = []
  let size = 0
  for (const f of inOrder(list, most)) {
    if (size > MOST_TEXT) break
    try { const text = new TextDecoder('utf-8').decode(await f.read()); size += text.length; files.push({ path: f.path, text }) } catch { /* one damaged file does not spoil the rest. It counts as left out. */ }
  }
  return { files, skipped: list.length - files.length }
}
const CLOUD: [Target, string, RegExp][] = [
  ['aws', 'AWS', /\bprovider\s+"aws"|\bboto3\b|@aws-sdk\/|aws-cdk|\bbedrock-runtime\b|amazonaws\.com/], ['azure', 'Azure', /\bprovider\s+"azurerm"|\bazure[.-](identity|ai|search|storage|openai)|AzureOpenAI|@azure\//], ['gcp', 'Google Cloud', /\bprovider\s+"google"|google[.-]cloud|\bvertexai\b|@google-cloud\//], ['neutral', 'Kubernetes', /^[ \t]*kind:[ \t]*(Deployment|StatefulSet|HorizontalPodAutoscaler)\b/m],
]
export function readRepo(files: { path: string; text: string }[], skipped = 0, label = ''): RepoReading {
  const root = files[0]?.path.includes('/') && files.every((f) => f.path.startsWith(`${files[0]!.path.split('/')[0]}/`)) ? `${files[0]!.path.split('/')[0]}/` : '', short = (p: string) => p.slice(root.length)
  const langs = new Map<string, number>(), pieces: RepoReading['pieces'] = [], smells: RepoReading['smells'] = [], calls: string[] = []
  let lines = 0, cells = 0
  for (const f of files) {
    const lang = LANG[extOf(f.path)]; if (lang) langs.set(lang, (langs.get(lang) ?? 0) + 1)
    if (/readme\.md$/i.test(f.path) || /\.(ya?ml|toml|sql)$|package\.json$|requirements/i.test(f.path) && !/docker-compose/i.test(f.path)) { lines += f.text.split('\n').length; if (/readme/i.test(f.path)) continue }
    const r = readCode(f.text), path = short(f.path)
    lines += r.lines; cells += r.cells
    // Tests, demos and samples say how the system is checked, not what it is made of.
    const practice = /(^|\/)(tests?|__tests__|examples?|demos?|samples?|fixtures)\/|(_test|\.test|\.spec|demo|example)\.\w+$|(^|\/)test_/i.test(path)
    for (const p of r.pieces) { if (practice && p.kind !== 'evals') continue; const had = pieces.find((x) => x.name === p.name), sure = USED.test(p.text) || p.name.includes('Tools the'); if (!had) pieces.push({ ...p, path, files: 1, sure }); else { had.files++; if ((sure && !had.sure) || (MANIFEST.test(had.path) && !MANIFEST.test(path) && sure)) Object.assign(had, p, { path, sure }) } }
    if (r.pieces.some((p) => p.kind === 'model') && !MANIFEST.test(path)) calls.push(f.text)
    // What a whole file is missing is judged over the whole repository below.
    for (const s of r.smells) if (s.text && smells.filter((x) => x.title === s.title && (x.severity === 'low') === practice).length < 4) smells.push({ ...s, path, ...(practice ? { severity: 'low' as const } : {}) })
  }
  if (calls.length) for (const s of readCode(calls.join('\n')).smells) if (!s.text) smells.push({ ...s, line: 0, path: `${calls.length} ${calls.length === 1 ? 'file that calls' : 'files that call'} a model` })
  const readme = files.find((f) => /^readme\.md$/i.test(short(f.path)))?.text ?? '', title = /^#\s+([^|\n]+)$/m.exec(readme.slice(0, 4000).split('\n').slice(0, 30).join('\n'))?.[1]?.slice(0, 400).replace(/[*_`[\]]|\([^()]*\)|!\[[^\]]*\]/g, '').trim(), about = readme.slice(0, 40_000).split(/\n[^\S\n]*\n/).map((x) => x.slice(0, 4000).replace(/<[^<>]+>|!\[[^\[\]]*\]\([^()]*\)|[*_`>#]/g, '').replace(/\[([^\[\]]+)\]\([^()]+\)/g, '$1').replace(/\s+/g, ' ').trim()).find((x) => x.length > 40 && x !== title && x.split('|').length < 3) ?? ''
  const clouds = CLOUD.map(([t, n, r]) => ({ t, n, hits: files.filter((f) => r.test(f.text)).length })).filter((c) => c.hits).sort((x, y) => y.hits - x.hits), clues: string[] = []
  const many = (r: RegExp) => files.filter((f) => r.test(f.path)).length, say = (n: number, one: string, more: string) => { if (n) clues.push(n === 1 ? one : `${n} ${more}`) }
  for (const c of clouds) clues.push(`${c.n}, in ${c.hits} ${c.hits === 1 ? 'file' : 'files'}`)
  say(many(/\.(tf|bicep)$/), 'one infrastructure file', 'infrastructure files'); say(many(/(^|\/)(tests?|__tests__|evals?)\/|(_test|\.test|\.spec)\.\w+$/i), 'one test file', 'test files'); say(many(/\.github\/workflows\//), 'one build workflow', 'build workflows'); say(many(/dockerfile$/i), 'one container', 'containers')
  // A list of product names is not a system. Parts count when the code really imports or uses them.
  const sure = pieces.some((p) => p.sure && ['model', 'scorer', 'embed', 'trainer', 'ocr', 'stt'].includes(p.kind)), kept = sure ? pieces.filter((p) => p.sure) : pieces, kinds = new Set(kept.map((p) => p.kind)), end = conclude((k) => kinds.has(k), files.map((f) => f.text).join('\n').slice(0, 4_000_000)), rank = { high: 0, medium: 1, low: 2 }
  return {
    name: (title || label.replace(/\.zip$/i, '').replace(/-(main|master)$/, '') || root.replace(/\/$/, '').replace(/-(main|master)$/, '') || 'My repository').slice(0, 60), about: about.slice(0, 240), files: files.length + skipped, read: files.length, skipped,
    languages: [...langs].sort((a, b) => b[1] - a[1]).slice(0, 6), language: [...langs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Code', lines, cells, pieces: kept.sort((a, b) => b.files - a.files), sure, smells: smells.sort((a, b) => rank[a.severity] - rank[b.severity]),
    pattern: end.pattern, missing: kept.length ? end.missing : [], ...(clouds[0] ? { target: clouds[0].t } : {}), clues,
  }
}
