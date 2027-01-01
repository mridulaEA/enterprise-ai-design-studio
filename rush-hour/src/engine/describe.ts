import type { Area3, DataClass, Scenario, Target, Workload } from './types.ts'

/** Reads a plain description and fills in a first design. It matches words and numbers. It sends nothing anywhere, and it does not pretend to understand. */
export interface Found { what: string; value: string; from: string }
export interface Reading { scenario: Scenario; patterns: { id: string; score: number; because: string[] }[]; target?: Target; area?: 'us' | 'eu'; found: Found[]; missing: string[] }

const PATTERNS: [string, number, RegExp][] = [
  ['rag', 3, /\b(question|answer|knowledge|polic(y|ies)(?!holder)|handbook|documentation|search|faq|guide(?!wire)|wiki|intranet|find information)\w*/gi], ['rag', 2, /\b(chatbot|assistant|help ?desk|look up|cit(e|ation)|source)s?\b/gi],
  ['agent', 5, /\b(updat|chang|creat|cancel|book|submit|post)\w*\b[^.\n]{0,40}\b(systems?|records?|CRM|ERP|orders?|accounts?|diary|calendar)\b/gi], ['agent', 3, /\b(refund|book|cancel|update|change|order|reset|approv|act|action|resolve|process a|take action|agent|automat\w+|submit)\w*/gi], ['agent', 2, /\b(customer service|support|ticket|workflow|case)s?\b/gi],
  ['crew', 4, /\b(multi-?agent|several agents|team of agents|research report|investigat\w+|due diligence|long report|analys[ei]s? of many|deep research)\b/gi],
  ['docs', 4, /\b(invoice|form|scan|paper|pdf|claim form|receipt|extract|ocr|statement|contract intake|document processing|bill of lading)s?\b/gi], ['docs', 2, /\b(fields?|upload(ed)?|back ?office|mail ?room)\b/gi],
  ['voice', 10, /\b(phone|calls a day|call cent(er|re)|voice|speech|spoken|telephone|ivr|callers?)\b/gi], ['sql', 5, /\b(sql|warehouse|dashboard|metrics?|kpis?|ask (your|our) data|analytics|business questions?|reporting)\b/gi],
  ['gateway', 5, /\b(gateway|all (our )?teams|shared platform|platform for|central(ly)? govern|many models|chargeback|multi-?tenant)\b/gi], ['score', 5, /\b(fraud|scor(e|ing)|risk score|credit decision|predict|classif\w+|milliseconds?|real-?time decision|churn)\b/gi],
  ['batch', 5, /\b(forecast|overnight|nightly|batch|every night|demand planning|each morning)\b/gi], ['edge', 6, /\b(camera|image|visual|photo|inspection|edge device|defect|drone|video feed|factory line)s?\b/gi],
  ['private', 5, /\b(on-?prem\w*|our own gpus?|self-?host\w*|open[- ]weights?|air-?gapped|sovereign|cannot leave|must not leave|own hardware)\b/gi], ['graph', 5, /\b(knowledge graph|relationships? between|connected|linked|ownership|who owns|lineage|supply network|impact of a change)\b/gi],
  ['chat', 4, /\b(chat ?bots?|conversation(al)?|live chat|streaming answers?|co-?writer|writing (assistant|helper)|chat widget|free (plan|tier|account)s?|subscription)\b/gi], ['notes', 7, /\b(meetings?|recordings?|transcri\w+|minutes of|lectures?|podcasts?|webinars?)\b/gi], ['browser', 7, /\b(portals?|browser|web ?forms?|click(s|ing)? through|log(ging)? in to (the )?(web)?sites?|RPA|screen scrap\w+)\b/gi],
  ['creative', 7, /\b(generate (images?|pictures?|video)|images? generation|ad creative|banners?|artwork|storyboards?|product photos?|video clips?|photo ?shoots?)\b/gi], ['tuned', 7, /\b(fine-?tun\w+|distill?\w*|custom model|train(ing)? (a|our|your) (own )?(small )?model|adapters?|lora|translat(e|es|ing|ion)\b)/gi],
  ['author', 4, /\b(draft\w*|write|writing|report writing|proposal|summary for|content|campaign|newsletter|medical writing|generate (text|copy))\b/gi], ['code', 6, /\b(code|pull request|developer|repository|legacy|cobol|refactor\w*|unit tests?|software engineer\w*|migration of)\b/gi],
  ['recs', 6, /\b(recommend\w*|personali[sz]\w+|next best|for you|product suggestions?|ranking)\b/gi], ['stream', 5, /\b(sensors?|telemetry|anomal\w+|logs?|events? per second|iot|alarms?|predictive maintenance|monitor\w*)\b/gi], ['evalops', 5, /\b(evals?|evaluat\w+|test set|release gate|benchmark|judge model|regression tests?|red.?team\w*)\b/gi],
]
const SECTORS: [string, RegExp][] = [
  ['Banking', /\b(bank|loan|mortgage|card payment|account holder|kyc|aml)\w*/i], ['Insurance', /\b(insur\w+|claims?|underwrit\w+|policyholder|broker)\b/i], ['Capital markets', /\b(trad(e|ing)|portfolio|equit(y|ies)|fund manager|securities|hedge)\b/i], ['Healthcare', /\b(patient|hospital|clinic\w*|doctor|nurse|medical record|radiolog\w+)\b/i], ['Life sciences', /\b(pharma\w*|clinical trial|drug|biotech|gxp|adverse)\b/i],
  ['Retail', /\b(shop|retail|store|shopper|e-?commerce|basket)s?\b/i], ['Consumer goods', /\b(consumer goods|brand|fmcg|cpg|trade promotion)\b/i], ['Manufacturing', /\b(factory|manufactur\w+|machine|plant|assembly|operator)s?\b/i], ['Energy and utilities', /\b(energy|utility|grid|power|wind|solar|water company|oil|gas)\b/i], ['Telecom', /\b(telecom|mobile network|broadband|subscriber)s?\b/i],
  ['Media and entertainment', /\b(media|film|music|news|publisher|streaming service|broadcast)\b/i], ['Public sector', /\b(government|citizen|council|ministry|public sector|benefits|permit)s?\b/i], ['Travel and hospitality', /\b(hotel|airline|flight|travel|guest|passenger)s?\b/i], ['Transport and logistics', /\b(logistics|freight|shipment|parcel|delivery|warehouse robots|customs|truck)s?\b/i], ['Automotive', /\b(car|vehicle|automotive|dealer)s?\b/i],
  ['Education', /\b(student|school|universit\w+|teacher|course|exam)s?\b/i], ['Software and technology', /\b(saas|software|developer|api customers|startup)s?\b/i], ['Professional services', /\b(law firm|lawyer|consult\w+|audit\w*|client matter)s?\b/i], ['Real estate and construction', /\b(property|tenant|construction|building site|real estate|lease)s?\b/i], ['Agriculture and food', /\b(farm\w*|crop|livestock|harvest|food processing)s?\b/i], ['Aerospace and defence', /\b(aircraft|aerospace|satellite|defen[cs]e)\b/i], ['Chemicals and materials', /\b(chemical|mining|steel|refinery|materials? science)s?\b/i], ['Charities and aid', /\b(charity|ngo|donor|humanitarian|aid worker)s?\b/i],
  ['Corporate functions', /\b(hr|human resources|finance team|procurement|legal team|payroll|employees?)\b/i],
]
const DATA: [DataClass, RegExp][] = [['health', /\b(health|patient|medical|diagnos\w+|clinical)\b/i], ['payment', /\b(payment|card number|credit card|bank account|refund)s?\b/i], ['children', /\b(child(ren)?|pupil|minor|school)s?\b/i], ['biometric', /\b(face|fingerprint|biometric|voice ?print)s?\b/i], ['secret', /\b(confidential|secret|trade secret|privileged|classified|sensitive)\b/i], ['personal', /\b(customer|personal|employee|name and address|email|user)s?\b/i]]
const LISTED: [Area3, RegExp][] = [['employment', /\b(recruit\w*|hiring|candidate|cv screening|performance review|shift allocation)\b/i], ['education', /\b(grad(e|ing)|exam|admission|student assessment)\w*/i], ['essential-services', /\b(credit decision|creditworth\w+|loan decision|benefit eligib\w+|life insurance pric\w+|health insurance pric\w+|emergency call)\b/i], ['infrastructure', /\b(power grid|water supply|gas network|rail signal\w*|critical infrastructure)\b/i], ['product-safety', /\b(medical device|triage|diagnos\w+|vehicle safety)\b/i]]
const SIZE: Record<string, number> = { k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, million: 1e6, bn: 1e9, billion: 1e9 }
const number = (n: string, unit?: string) => Number(n.replace(/,/g, '')) * (unit ? SIZE[unit.toLowerCase()] ?? 1 : 1)
const N = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|thousand|mn?|million|bn|billion)?'

export function describe(text: string): Reading {
  // Long runs of spaces say nothing, and some of the patterns below would take very long over them.
  const t = text.slice(0, 20000).replace(/[^\S\n]+|[\u0000-\u0008\u000b-\u001f\u007f]+/g, ' ').replace(/ ?\n[\n ]*/g, '\n'), found: Found[] = [], missing: string[] = [], load: Partial<Workload> = {}
  const note = (what: string, value: string, from: string) => found.push({ what, value, from: from.trim().slice(0, 90) })
  const scores = new Map<string, { n: number; because: Set<string> }>()
  // “Request for proposal” names the document, not the work.
  const work = t.replace(/\b(requests? for (a )?(proposals?|quotations?|information)|RF[PQI]s?)\b|\b(proposals?|offers?|bids?) (is|are|must be|should be|will be)\b[^.\n]*/gi, ' ')
  for (const [id, weight, r] of PATTERNS) for (const m of work.matchAll(r)) { const e = scores.get(id) ?? { n: 0, because: new Set<string>() }; const word = m[0].toLowerCase(), had = [...e.because].some((x) => x === word || x === `${word}s` || word === `${x}s`); if (!had) { e.n += weight; e.because.add(word) } scores.set(id, e) }
  const patterns = [...scores].map(([id, e]) => ({ id, score: e.n, because: [...e.because].slice(0, 5) })).sort((x, y) => y.score - x.score)
  const top = patterns[0]?.id ?? 'rag'

  const rate = new RegExp(`\\b${N}\\s+([a-z -]{0,40}?)\\s*(?:a|per|each|every|/)\\s*(second|minute|hour|day|week|month|year)\\b`, 'i').exec(t)
  if (rate) {
    const per: Record<string, number> = { second: 36000, minute: 600, hour: 10, day: 1, week: 1 / 7, month: 1 / 30, year: 1 / 365 }
    load.perDay = Math.max(1, Math.round(number(rate[1]!, rate[2]) * per[rate[4]!.toLowerCase()]!)); note('Requests a day', load.perDay.toLocaleString('en-US'), rate[0])
  }
  const users = new RegExp(`\\b${N}\\s+(?:[a-z-]+\\s+){0,2}(people|users|employees|staff|customers|members|students|patients|agents|subscribers|citizens|residents|drivers|engineers|lawyers|nurses|clinicians)\\b`, 'i').exec(t)
  if (users && users.index !== rate?.index) { load.users = Math.round(number(users[1]!, users[2])); note('People who use it', load.users.toLocaleString('en-US'), users[0]); if (!load.perDay) { load.perDay = Math.max(10, Math.round(load.users * 1.5)); note('Requests a day', `${load.perDay.toLocaleString('en-US')}, guessed at 1.5 for each person`, users[0]) } }
  if (!load.perDay) missing.push('How many requests a day? 10,000 is used until you say.')
  const quick = /\b(?:within|under|in less than|below|in about|in|faster than)\s+(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|secs?|seconds?|minutes?|mins?|hours?)\b/i.exec(t)
  let p95 = 0
  if (quick) { const u = quick[2]!.toLowerCase(); p95 = Number(quick[1]) * (u.startsWith('ms') || u.startsWith('milli') ? 0.001 : u.startsWith('h') ? 3600 : u.startsWith('m') ? 60 : 1); note('Goal for speed', `${p95 < 1 ? `${Math.round(p95 * 1000)} ms` : `${p95} s`}`, quick[0]) } else missing.push('How fast must it be? A usual goal for this kind of system is used.')
  // “99.9% available” is a goal for uptime. “95% of answers within 8 seconds” is a goal for speed, and says nothing about failures.
  const shares = [...t.matchAll(/\b(9\d(?:[.,]\d+)?)\s*%/g)], around = (m: RegExpMatchArray) => t.slice(Math.max(0, m.index! - 70), m.index! + 70)
  const up = shares.find((m) => /availab|uptime|must work|succe|reliab/i.test(around(m))) ?? shares.find((m) => !/\b(within|under|less than|accura|seconds?|minutes?)\b/i.test(around(m))); const ok = up ? Number(up[1]!.replace(',', '.')) : 99; if (up) note('Share that must work', `${ok}%`, up[0])
  const pages = /\b(\d+)[- ]pages?\b/i.exec(t); if (pages) { load.pages = Number(pages[1]); note('Pages each', pages[1]!, pages[0]) }

  const sector = SECTORS.map(([name, r]) => [name, t.match(new RegExp(r.source, 'gi'))?.length ?? 0] as const).sort((x, y) => y[1] - x[1])[0]!
  if (sector[1]) note('Industry', sector[0], t.match(SECTORS.find(([n]) => n === sector[0])![1])![0]); else missing.push('Which industry is it for? That decides which rules to check.')
  const data = DATA.filter(([, r]) => r.test(t)).map(([d]) => d); for (const [d, r] of DATA) if (data.includes(d)) note('Kind of data', d, r.exec(t)![0])
  const listed = LISTED.find(([, r]) => r.test(t)); if (listed) note('Listed area in the EU AI Act', listed[0].replace('-', ' '), listed[1].exec(t)![0])
  const eu = /\b(eu|europe(an)?|gdpr|germany|france|netherlands|spain|italy|ireland|sweden|poland)\b/i.exec(t); if (eu) note('Region', 'Europe', eu[0])
  const clouds: [Target, RegExp][] = [['hybrid', /\b(hybrid|own data cent(er|re)|on-?prem\w*)\b/i], ['neutral', /\b(cloud[- ](agnostic|neutral)|any cloud|multi-?cloud|vendor lock-?in|kubernetes)\b/i], ['aws', /\b(aws|amazon|bedrock)\b/i], ['azure', /\b(azure|microsoft|m365|office 365|teams)\b/i], ['gcp', /\b(gcp|google cloud|vertex|gemini)\b/i]]
  const cloud = clouds.find(([, r]) => r.test(t)); if (cloud) note('Platform', { aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud', hybrid: 'Hybrid', neutral: 'Cloud-neutral' }[cloud[0]], cloud[1].exec(t)![0]); else missing.push('Which cloud? AWS is shown first, and you can switch at any time.')
  const outside = /\b(customers?|citizens?|patients?|students?|guests?|passengers?|shoppers?|the public|visitors?|callers?|residents?)\b/i.exec(t), inside = /\b(employees?|staff|our teams?|analysts?|engineers?|lawyers?|nurses?|advisers?|agents? in|underwriters?|officers?)\b/i.exec(t)
  const audience: Scenario['audience'] = ['score', 'recs', 'batch', 'edge', 'stream', 'gateway'].includes(top) ? 'machines' : outside && (!inside || outside.index < inside.index) ? 'customers' : 'staff'
  note('Who it serves', audience, (audience === 'customers' ? outside?.[0] : inside?.[0]) ?? 'Not stated, so staff is assumed')
  const alone = /\b(automatically|without (a )?(human|person)|on its own|end[- ]to[- ]end|straight[- ]through)\b/i.exec(t), ask = /\b(approv\w+|sign[- ]?off|review(ed)? by|human in the loop|a person (must|decides|approves))\b/i.exec(t), draft = /\b(draft|suggest|recommend|propose)\w*\b/i.exec(t)
  const acts = ['agent', 'docs', 'voice', 'code', 'browser', 'notes'].includes(top)
  const autonomy: Scenario['autonomy'] = alone ? 3 : ask ? 2 : draft ? 1 : acts ? 2 : 0
  note('How much it may do', ['Suggests', 'Drafts', 'Acts after approval', 'Acts within limits'][autonomy]!, (alone ?? ask ?? draft)?.[0] ?? 'Not stated')
  const systems = [...new Set([...t.matchAll(/\b(SAP|Salesforce|ServiceNow|Workday|Oracle|Dynamics|Jira|Confluence|SharePoint|Snowflake|Databricks|Zendesk|HubSpot|Epic|Guidewire|Temenos|GitHub|GitLab|Slack|Outlook|Gmail|CRM|ERP|EHR|data warehouse|mainframe|billing system|order system|policy system|claims system|case system|ticket system|HR system)\b/gi)].map((m) => m[0].charAt(0).toUpperCase() + m[0].slice(1)))].slice(0, 4)
  if (systems.length) note('Systems it touches', systems.join(', '), systems[0]!)
  const first = t.trim().split(/[.\n!?]/)[0]!.trim().replace(/^#+\s*/, '').replace(/^(request for (a )?(proposals?|quotations?|information)|RF[PQI]|(project |creative )?brief|statement of work|requirements?( document)?|(functional )?specification)\b\s*(for|[:–—-])?\s*(an?|the)?\s*/i, '').replace(/^(we (want|need|would like|are building|plan)( to)?( build| create)?( an?)?|build( me)?( an?)?|i (want|need)( an?)?|create( an?)?)\s+/i, '')
  const title = (first.length > 58 ? `${first.slice(0, 55).replace(/\s\S*$/, '')}…` : first) || 'My system'
  // A long document opens with who is asking. The sentence that says what they want comes later.
  const all = t.trim().split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean), wants = all.find((x) => /\b(we (want|need|would like|are looking for|plan)|the (system|assistant|agent|service|tool|solution) (will|shall|must|should))\b/i.test(x)), opening = /^(#|requests? for|RF[PQI]\b|we are\b|introduction|background|overview|about )/i.test(all[0] ?? '')
  const line = opening && wants ? wants.replace(/^we (want|need|would like|are looking for|plan)( to)?( build| create| buy)?\s+/i, '').replace(/^./, (c) => c.toUpperCase()) : all.slice(0, 2).join(' ')
  const usual: Record<string, number> = { rag: 12, agent: 25, crew: 420, docs: 180, voice: 2.5, sql: 25, gateway: 10, score: 0.2, batch: 60, edge: 0.3, private: 18, graph: 30, author: 150, code: 1500, recs: 0.3, stream: 3, evalops: 15, chat: 12, notes: 900, browser: 180, creative: 300, tuned: 3 }
  return {
    patterns, ...(cloud ? { target: cloud[0] } : {}), ...(eu ? { area: 'eu' as const } : {}), found, missing,
    scenario: {
      id: 'mine', title: title.charAt(0).toUpperCase() + title.slice(1), line: line.slice(0, 240), group: 'industry', sector: sector[1] ? sector[0] : 'Your own', pattern: top, who: audience === 'customers' ? 'Customers' : audience === 'machines' ? 'Requests' : 'Your people', audience, load: { ...load, ...(autonomy >= 1 && autonomy < 3 ? {} : {}) }, systems: systems.length ? systems : acts ? ['Your main system'] : [], data: data.length ? data : ['internal'], rule3: listed?.[0] ?? 'none', autonomy,
      slo: { p95: p95 || usual[top] || 15, ok }, value: { kind: 'minutes', each: 6, rate: 40, share: 0.6 }, first: 'Not known yet', worst: 'You have not said yet. Write down the worst thing it could do, because that decides everything else.',
      evals: [{ what: 'Does what you described', target: 95, now: 91, cases: 300, by: 'model' }], rules: listed || eu ? ['EU AI Act', ...(data.some((d) => d !== 'internal' && d !== 'secret') ? ['GDPR'] : [])] : data.includes('health') ? ['Health privacy law'] : [], tags: ['your own'],
    },
  }
}
