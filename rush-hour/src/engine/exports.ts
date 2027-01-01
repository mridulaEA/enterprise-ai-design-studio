import { designFile, defaults, type Definition, type Replay } from './replay.ts'
import { bicep } from './bicep.ts'
import { c4Containers, c4Context, dataFlow, flows, node } from './c4.ts'
import { helm } from './helm.ts'
import { answers, TOPICS, type Ask, type Met } from './intake.ts'
import { rehearsal } from './rehearse.ts'
import { costBook, workbook } from './sheet.ts'
import { ROLES, type Evidence, type Verdict, grades } from './board.ts'
import { FACETS, VERDICTS } from './evals.ts'
import { materials, AUTONOMY } from './governance.ts'
import { fmt, pct, near, secs, usd, type Assessment, unitsOf } from './model.ts'
import { infrastructure, type File } from './infra.ts'
import { meets } from './simulate.ts'
import type { Call, Design, Target } from './types.ts'

export const TARGETS: Record<Target, string> = { aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud', hybrid: 'Hybrid', neutral: 'Cloud-neutral' }
export interface Pack extends Evidence { board: Verdict; replay?: Replay; custom?: Definition; declared: ReadonlySet<string>; note?: string; /** What a brief asked for, when the design began as one. */ asks?: Ask[] }
const row = (...c: (string | number)[]) => `| ${c.map((x) => String(x).replace(/\|/g, '/')).join(' | ')} |`
const table = (head: string[], rows: (string | number)[][]) => [row(...head), row(...head.map(() => '---')), ...rows.map((r) => row(...r))].join('\n')
const cell = (x: string | number) => { const s = String(x); const safe = /^[=+\-@\t\r]/.test(s) && typeof x !== 'number' ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe }
export const csv = (rows: (string | number)[][]) => `${rows.map((r) => r.map(cell).join(',')).join('\n')}\n`
const day = (now: Date) => now.toISOString().slice(0, 10)
const STATE = { in: 'In place', part: 'Partly', out: 'Missing' }
export const MET: Record<Met, string> = { yes: 'Yes', part: 'Partly', no: 'Not yet', ask: 'Decide' }
const choices = (d: Design, a?: Assessment) => {
  const a_ = a && [...a.parts.values()].find((p) => p.booked)
  const k = d.knobs
  return ([
    ['Model', { small: 'Small and fast', medium: 'Middle', large: 'Strongest' }[k.tier]], k.smallShare ? ['Easy work', `${pct(k.smallShare)} goes to a small model`] : 0, k.cacheHit ? ['Answer cache', `About ${pct(k.cacheHit)} of questions`] : 0, k.trim ? ['Shorter prompts', `${pct(k.trim)} less text`] : 0,
    k.stepCap ? ['Limit on steps', `${k.stepCap} for each job`] : 0, k.batchShare ? ['Half-price lane', `${pct(k.batchShare)} of the work`] : 0, ['Tries after a failure', String(k.retries)], ['Circuit breaker', k.breaker ? 'Yes' : 'No'], ['Second region for models', k.routes > 1 ? 'Yes' : 'No'], ['Second model vendor', k.spare ? 'Yes' : 'No'],
    ['Actions safe to repeat', k.idempotent ? 'Yes' : k.checkFirst ? 'Looks up what happened first' : 'No'], k.reserve && a_?.booked ? ['Reserved model capacity', `${unitsOf(a_.booked.units, a_.booked.unit)}${k.spill ? ', and overflow pays by the token' : ', and overflow is turned away'}`] : 0, k.links ? ['Private links', 'Cloud services are reached inside your own network'] : 0, ['Model calls kept in region', k.regional ? 'Yes' : 'No'], ['Share checked by a person', k.reviewShare < 0.01 && k.reviewShare > 0 ? `${+(k.reviewShare * 100).toPrecision(2)}%` : pct(k.reviewShare)], ['Rounds of fixing failures', String(k.tuning)],
  ] as ([string, string] | 0)[]).filter((x): x is [string, string] => !!x)
}

/* ------------------------------- Diagrams -------------------------------- */
export function mermaid(a: Assessment): string {
  const safe = (s: string) => s.replace(/["()[\]{}]/g, '')
  const lines: Record<string, string> = { request: '#0a5cff', knowledge: '#00a3ad', action: '#e0218a', background: '#9a6324', control: '#3b4252' }
  const used = new Set([...a.parts.values()].map((p) => p.spec.line))
  return ['flowchart LR', ...[...a.parts.values()].map((p) => `  ${node(p.id)}["${safe(p.name)}<br/><small>${safe(p.product.name)}</small>"]:::${p.spec.line}`), ...flows(a).map((f) => `  ${node(f.from)} ${f.later ? '-.->' : '-->'}|${safe(f.label)}| ${node(f.to)}`), ...[...used].map((l) => `  classDef ${l} fill:#ffffff,stroke:${lines[l]},stroke-width:3px,color:#0e1116`)].join('\n') + '\n'
}
/** One request, step by step, as a sequence diagram. */
export function sequence(a: Assessment): string {
  const out = ['sequenceDiagram', '  autonumber'], safe = (s: string) => s.replace(/[;:#]/g, ',')
  const used = [...a.parts.values()].filter((p) => p.perRequest > 0 || p.kind === 'channel')
  for (const p of used) out.push(`  ${p.kind === 'channel' || p.kind === 'approval' ? 'actor' : 'participant'} ${node(p.id)} as ${safe(p.name)}`)
  const start = used.find((p) => p.kind === 'channel')?.id ?? 'users'
  const walk = (calls: Call[], from: string) => { for (const c of calls) { const part = a.parts.get(c.to); if (c.repeat !== undefined) out.push(`  loop ${safe(c.label)}`); if (part) out.push(`  ${node(from)}${c.later ? '-)' : '->>'}${node(c.to)}: ${safe(c.label)}`); if (c.inside) walk(c.inside, part ? c.to : from); if (c.repeat !== undefined) out.push('  end') } }
  let from = start
  for (const c of a.pattern.plan) { walk([c], from); if (!c.later && a.parts.has(c.to)) from = c.to }
  return `${out.join('\n')}\n`
}

/* ------------------------------- Documents ------------------------------- */
export function decisionRecord(p: Pack, now = new Date()): string {
  const { a, run, evals, board, tier, case: c } = p, s = a.scenario, d = a.design
  const first = a.firstToBreak ? a.parts.get(a.firstToBreak)!.name : 'nothing we tested'
  return `# ${s.title} on ${TARGETS[d.target]}

- **Status:** ${board.decision === 'approved' ? 'Ready to approve' : board.decision === 'conditions' ? 'Ready to approve, with conditions' : 'Draft. Not ready to approve'}
- **Date:** ${day(now)}
- **Owner:** ${p.declared.has('owner') ? 'Named. Write the name here' : 'Nobody yet'}
- **Decides:** ${board.conditions[0] ? ROLES[board.conditions[0].owner].name : 'The review board'}

## What we need

${s.line} It serves ${s.who.toLowerCase()}, about ${fmt(a.work.perDay * d.load)} times a day. ${s.slo.ok}% must work, and 95 in 100 must finish within ${secs(s.slo.p95)}.

The worst thing that could happen: ${s.worst.charAt(0).toLowerCase()}${s.worst.slice(1)}

## What we chose

${a.pattern.about}

${table(['Part', 'Product', 'Why it is there'], [...a.parts.values()].map((x) => [x.name, x.product.name, x.spec.why]))}

## Choices that shape it

${table(['Choice', 'Setting'], choices(d, a))}

## What we measured

These figures come from a model of the system, not from the real one.

- **Traffic profile:** ${run.shape}, seed ${run.seed}, sample target ${run.requested}, ${run.requests} completed.
- **Load:** ${run.requests ? `${(run.okRate * 100).toFixed(2)}% worked, and 95 in 100 finished within ${near(run.p95, s.slo.p95)}. ${meets(run, s) ? 'That meets the goal.' : 'That misses the goal.'}` : 'Untested. Nothing arrived in the test run.'}
- **Room to grow:** ${Number.isFinite(a.breaksAt) ? `${first} runs out at about ${fmt(a.breaksAt)} times today’s load.` : 'No limit found.'}
- **Tests:** ${evals.gate === 'open' ? 'all pass.' : evals.gate === 'blind' ? 'there are none in this design.' : `${evals.failing} of ${evals.results.length} need improvement or more evidence.`}
- **Cost:** ${usd(a.tech)} a month for technology (${usd(a.each)} a request)${a.people ? `, and ${usd(a.people)} for people who review` : ''}.
- **Value:** ${c.payback ? `pays back in about ${c.payback} months, on cautious guesses.` : `does not pay back in ${c.terms.months} months, on cautious guesses.`}
- **EU AI Act:** ${tier.name.toLowerCase()}. ${tier.why}

## What we turned down

${d.target === 'neutral' ? '- **One cloud’s own services.** Less work to run, harder to leave.' : '- **A cloud-neutral stack.** Easier to leave, more work to run.'}
${d.knobs.tier === 'large' ? '- **A smaller model everywhere.** Cheaper, but the tests fell short.' : '- **The strongest model everywhere.** Better on hard cases, at several times the price.'}
- **No human review.** ${a.people ? 'Cheaper, but the worst case above would reach someone.' : 'There is none today. That was a choice, and it is written down here.'}

## What follows from this

${board.conditions.length ? board.conditions.map((x) => `- ${x.blocks ? '**Before launch:** ' : ''}${x.why} ${x.what} *(${ROLES[x.owner].name})*`).join('\n') : '- Nothing is outstanding.'}

## When to look at this again

- When load passes ${Number.isFinite(a.breaksAt) ? fmt(a.breaksAt * 0.7) : '5'} times today’s
- When a model is retired, or a cheaper one passes the same tests
- When the rules change${tier.from && tier.from.date > day(now) ? `. Next date: ${tier.from.date}` : ''}
`
}
export function designPack(p: Pack, now = new Date()): string {
  const { a, run, evals, controls, attacks, board } = p, s = a.scenario, m = materials(a, p.declared), g = grades(p)
  return `${decisionRecord(p, now)}
---

# Supporting detail

## Score

${table(['Question', 'Score', 'Answer'], g.list.map((x) => [x.name, `${x.score}`, x.says]))}

${p.asks?.length ? `## What the brief asks for

${table(['', 'It asks', 'Page', 'Answered', 'How'], answers(p.asks, a, run).map((x) => [x.ask.id, x.ask.text, x.ask.page, MET[x.met], x.by]))}

` : ''}## Map

\`\`\`mermaid
${mermaid(a)}\`\`\`

## Where data crosses a boundary

Thick red lines go from one owner to another. Those are the ones to defend.

\`\`\`mermaid
${dataFlow(a)}\`\`\`

## Limits, tightest first

${table(['Part', 'What runs out', 'Used', 'Limit', 'Runs out at', 'Where the limit comes from'], a.uses.slice(0, 12).map((u) => [a.parts.get(u.part)!.name, u.what, fmt(u.used), fmt(u.limit), Number.isFinite(u.breaksAt) ? `${fmt(u.breaksAt)}×` : 'never', u.basis === 'vendor' ? `Vendor: ${u.source ?? 'see catalogue'}` : 'Our assumption']))}

## Monthly bill

${table(['Part', 'Product', 'A month'], [...a.byPart].sort((x, y) => y[1] - x[1]).filter(([, v]) => v > 0.005).map(([id, v]) => [a.parts.get(id)!.name, a.parts.get(id)!.product.name, usd(v)]))}

## What happened in the run

${run.story.map((x) => `- ${x}`).join('\n')}

## Tests

${table(['Test', 'Kind', 'Target', 'Result', 'Likely range', 'Verdict'], evals.results.map((r) => [r.goal.what, FACETS[r.facet], `${r.goal.target}%`, `${r.score.toFixed(1)}%`, `${r.low.toFixed(1)}–${r.high.toFixed(1)}%`, VERDICTS[r.verdict]]))}

## Safeguards

${table(['Safeguard', 'State', 'Evidence', 'NIST AI RMF', 'ISO/IEC 42001', 'EU AI Act and others'], controls.map((c) => [c.title, STATE[c.state], c.evidence, c.nist, c.iso, c.act ?? '']))}

## Practice attacks

${table(['Attack', 'Result', 'Layers that were on', 'OWASP'], attacks.map((x) => [x.title, { stopped: 'Stopped', slowed: 'Slowed', through: 'Got through' }[x.outcome], x.layers.filter((l) => l.on).map((l) => l.name).join('; ') || 'None', x.refs.join(', ')]))}

## What the agent is made of

${m.findings.length ? m.findings.map((f) => `- **${f.title}** (${f.severity}). ${f.why} ${f.fix}`).join('\n') : 'No findings.'}

## Review board

${board.summary}

${board.members.map((x) => `- **${ROLES[x.role].name}:** ${{ yes: 'Yes', if: 'Yes, if', no: 'Not yet' }[x.vote]}. ${x.points[0]?.says ?? ''}`).join('\n')}

---

*Loads, times and scores come from a simulation. Prices are list prices on the dates shown in the catalogue. Check all of them before you spend money. The legal notes are a first reading, not advice.*
${s.rules.length ? `\n*Rules to check for this industry: ${s.rules.join('; ')}.*\n` : ''}`
}
export function runbook(p: Pack): string {
  const { a } = p, k = a.design.knobs, s = a.scenario
  const name = (kind: string) => [...a.parts.values()].find((x) => x.kind === kind)?.name
  const tight = a.uses.filter((u) => !u.soft).slice(0, 3)
  return `# Runbook: ${s.title}

Keep this to one page. Read it out loud once a quarter.

## Is it broken?

- Fewer than ${s.slo.ok}% of requests work, over five minutes
- 95 in 100 take longer than ${secs(s.slo.p95)}
${a.pattern.watch.map((w) => `- Look at: ${w.toLowerCase()}`).join('\n')}

## Look here first

${tight.map((u, i) => `${i + 1}. **${a.parts.get(u.part)!.name}**, ${u.what.toLowerCase()}: ${pct(u.share)} of the limit is in use. ${u.raise?.length ? 'It can be raised. Ask before you need it.' : 'It cannot be raised, so ask for less.'}`).join('\n')}

## If the model stops answering

${k.spare ? '1. Calls should move to the second vendor by themselves. Check that they have.\n2. Watch the scores. The second model is not the same.\n3. Move back when the first has been steady for thirty minutes.' : k.routes > 1 ? '1. Calls should move to the second region by themselves. Check that they have.\n2. If both are down, there is nowhere else to go. Say so on the status page.' : '1. There is no second route. Say so on the status page.\n2. Do not add retries. They make the recovery slower.\n3. Afterwards, fix this.'}

## If ${s.systems[0] ?? 'another system'} is slow or down

${k.breaker ? '1. The breaker stops calls to it. Leave it alone.' : '1. There is no breaker. Turn off the feature that calls it.'}
2. ${k.defer ? 'New work is accepted and waits in line. Tell people it is “accepted”, not “done”.' : 'Requests that need it will fail. Tell people.'}
3. ${k.idempotent ? 'When it is back, waiting work is safe to send again.' : '**Do not send failed work again by hand.** Actions carry no number, so some would happen twice.'}

## If it is doing something wrong

1. Stop it at ${name('modelgw') ?? 'the service'}. ${p.declared.has('stop') ? 'You have practised this.' : 'Nobody has practised this yet. Do it this month.'}
2. Keep the records in ${name('trace') ?? name('monitor') ?? 'the logs'}. Do not tidy up.
3. Find work that was half done, and finish or undo it by hand.
4. Tell the owner, then risk and legal.
5. Add what went wrong to the saved tests, so it cannot come back.
`
}
/** A first set of test cases, ready to be filled with your own examples. */
export function testSet(p: Pack): string {
  const s = p.a.scenario
  return p.evals.results.map((r, i) => JSON.stringify({ id: `${s.id}-${String(i + 1).padStart(2, '0')}`, checks: r.goal.what, kind: r.facet, marked_by: r.goal.by === 'code' ? 'code' : r.goal.by === 'people' ? 'people' : 'judge model, checked against people', target_percent: r.goal.target, cases_needed: r.goal.cases, input: 'Put a real example here', expected: 'What a good answer must contain', must_not: i === 0 ? s.worst : 'Anything that is not in the source', groups: ['language', 'customer type', 'hard cases', 'past mistakes'] })).join('\n') + '\n'
}

/* --------------------------------- Data ---------------------------------- */
export const billCsv = (a: Assessment) => csv([['part', 'product', 'vendor', 'what', 'how it was worked out', 'unit price usd', 'per', 'usd a month', 'price from', 'source'], ...a.bill.map((b) => { const p = a.parts.get(b.part)!; return [p.name, p.product.name, p.product.vendor, b.what, b.how, +b.price.toPrecision(6), b.unit, +b.usd.toFixed(2), b.basis === 'vendor' ? 'vendor list price' : 'assumption', b.source ?? ''] })])
export const controlsCsv = (p: Pack) => csv([['safeguard', 'theme', 'state', 'evidence', 'why', 'nist ai rmf', 'iso 42001', 'owasp', 'eu ai act and others'], ...p.controls.map((c) => [c.title, c.theme, STATE[c.state], c.evidence, c.why, c.nist, c.iso, (c.owasp ?? []).join(' '), c.act ?? ''])])
export const materialsJson = (p: Pack, now = new Date()) => JSON.stringify({ format: 'agent-bill-of-materials', version: 1, made: day(now), ...materials(p.a, p.declared) }, null, 2) + '\n'
/** Findings in the format that code-scanning tools read. */
export const sarif = (p: Pack) => {
  const m = materials(p.a, p.declared)
  return JSON.stringify({ $schema: 'https://json.schemastore.org/sarif-2.1.0.json', version: '2.1.0', runs: [{ tool: { driver: { name: 'Rush Hour agent checks', version: '1.0.0', rules: m.findings.map((f) => ({ id: f.id, name: f.title, shortDescription: { text: f.title }, fullDescription: { text: f.why }, help: { text: f.fix }, defaultConfiguration: { level: f.severity === 'high' ? 'error' : f.severity === 'medium' ? 'warning' : 'note' } })) } }, results: m.findings.map((f) => ({ ruleId: f.id, level: f.severity === 'high' ? 'error' : f.severity === 'medium' ? 'warning' : 'note', message: { text: `${f.why} ${f.fix}` }, locations: [{ physicalLocation: { artifactLocation: { uri: `designs/${p.a.scenario.id}.json` }, region: { startLine: 1 } } }] })) }] }, null, 2) + '\n'
}
export const brief = (p: Pack): string => {
  const { a, run, board, case: c } = p, s = a.scenario, g = grades(p)
  return `${s.title} on ${TARGETS[a.design.target]}\n\n${s.line}\n\nScore ${g.total} of 100. ${board.summary}\n\n${g.list.map((x) => `${x.name} ${x.says}.`).join('\n')}\n\nTechnology: ${usd(a.tech)} a month, or ${usd(a.each)} a request.${a.people ? ` People who review: ${usd(a.people)} a month.` : ''}\n${run.requests ? `In the test run ${(run.okRate * 100).toFixed(1)}% worked, and 95 in 100 finished within ${secs(run.p95)}.` : 'Nothing arrived in the test run, so speed and failures are untested.'}\n${c.payback ? `It pays back in about ${c.payback} months.` : 'On careful guesses it does not pay back yet.'}\n`
}
export const AUTONOMY_WORDS = AUTONOMY

export const asksCsv = (p: Pack) => csv([['id', 'page', 'about', 'must or wish', 'requirement', 'answered', 'how'], ...answers(p.asks ?? [], p.a, p.run).map((x) => [x.ask.id, x.ask.page, TOPICS[x.ask.topic], x.ask.must ? 'must' : 'wish', x.ask.text, MET[x.met], x.by])])
/** The workbook, and the same figures as plain text so they can be read before it is saved. */
function book(p: Pack): File {
  const sheets = costBook(p.a, p.case, p.controls, TARGETS[p.a.design.target]), show = (c: unknown): string => { const v = c && typeof c === 'object' && 'v' in c ? (c as { v: unknown }).v : c; return v === null || v === undefined ? '' : typeof v === 'number' ? String(+v.toPrecision(6)) : String(v) }
  return { name: 'cost-and-case.xlsx', kind: 'sheet', data: workbook(sheets), text: `${sheets.map((s) => `${s.name}\n${'-'.repeat(s.name.length)}\n${s.rows.slice(0, 24).map((r) => r.slice(0, 8).map(show).join('\t')).join('\n')}${s.rows.length > 24 ? `\n… ${s.rows.length - 24} more rows` : ''}`).join('\n\n')}\n` }
}
const onAzure = (p: Pack) => p.a.design.target === 'azure' || (p.a.design.target === 'hybrid' && p.a.design.base === 'azure')

export interface Export { id: string; name: string; what: string; for: string; files: (p: Pack) => File[]; when?: (p: Pack) => boolean }
export const EXPORTS: Export[] = [
  { id: 'pack', name: 'Design pack', what: 'Everything in one document: decision, map, limits, bill, tests, safeguards and votes.', for: 'The review board', files: (p) => [{ name: 'design-pack.md', text: designPack(p), kind: 'md' }] },
  { id: 'adr', name: 'Decision record', what: 'What was chosen, what was turned down, and when to look again.', for: 'Architects', files: (p) => [{ name: 'decision-record.md', text: decisionRecord(p), kind: 'md' }] },
  { id: 'infra', name: 'Infrastructure code', what: 'Terraform or Kubernetes, sized for this design and tagged to a common standard. It stops at the plan.', for: 'Platform team', files: (p) => infrastructure(p.a) },
  { id: 'bicep', name: 'Bicep for Azure', what: 'The same Azure design in Microsoft’s own language. It compiles as it is, and stops before anything is created.', for: 'Platform team', when: onAzure, files: (p) => bicep(p.a, p.a.design.target === 'hybrid' ? [...p.a.parts.values()].filter((x) => !x.product.onPrem && !/-(dc|open)$/.test(x.product.id)) : undefined) },
  { id: 'helm', name: 'Helm chart', what: 'Your own containers as a chart for any Kubernetes cluster, with every size and setting in one values file.', for: 'Platform team', files: (p) => helm(p.a) },
  { id: 'map', name: 'Diagrams', what: 'The map, one request step by step, two C4 views, and where data crosses a boundary. All in Mermaid.', for: 'Anyone', files: (p) => [{ name: 'map.mmd', text: mermaid(p.a), kind: 'text' }, { name: 'one-request.mmd', text: sequence(p.a), kind: 'text' }, { name: 'c4-context.mmd', text: c4Context(p.a), kind: 'text' }, { name: 'c4-containers.mmd', text: c4Containers(p.a), kind: 'text' }, { name: 'data-flow.mmd', text: dataFlow(p.a), kind: 'text' }] },
  { id: 'excel', name: 'Excel workbook', what: 'The bill, the limits, the safeguards and the cash flow on five sheets. The totals are live formulas, so you can change a price and see what happens.', for: 'Finance', files: (p) => [book(p)] },
  { id: 'bill', name: 'Bill, line by line', what: 'Every price with its formula and source, ready for a spreadsheet.', for: 'Finance', files: (p) => [{ name: 'monthly-bill.csv', text: billCsv(p.a), kind: 'csv' }] },
  { id: 'materials', name: 'Agent bill of materials', what: 'Models, tools, data, rights and findings. Also as SARIF, for scanning tools.', for: 'Security', files: (p) => [{ name: 'agent-materials.json', text: materialsJson(p), kind: 'json' }, { name: 'findings.sarif', text: sarif(p), kind: 'json' }] },
  { id: 'controls', name: 'Safeguards register', what: 'Each safeguard, its state and the framework clause it answers.', for: 'Risk and legal', files: (p) => [{ name: 'safeguards.csv', text: controlsCsv(p), kind: 'csv' }] },
  { id: 'tests', name: 'Test set to fill in', what: 'One line for each thing to prove, with the target and the number of cases you need.', for: 'AI quality team', files: (p) => [{ name: 'test-set.jsonl', text: testSet(p), kind: 'json' }] },
  { id: 'asks', name: 'Requirements, answered', what: 'Each requirement from your brief, the page it came from, and the part of the design that answers it.', for: 'Whoever wrote the brief', when: (p) => !!p.asks?.length, files: (p) => [{ name: 'requirements.csv', text: asksCsv(p), kind: 'csv' }] },
  { id: 'rehearsal', name: 'Rehearsal server', what: 'A small stand-in for the model that is slow, full or down at the same moments as your last run. Point your real application at it and see what it does.', for: 'Developers', files: (p) => [{ name: 'rehearsal.mjs', text: rehearsal(p.a, p.run), kind: 'text' }] },
  { id: 'runbook', name: 'Runbook', what: 'One page for the person who gets the call at night.', for: 'On-call team', files: (p) => [{ name: 'runbook.md', text: runbook(p), kind: 'md' }] },
  { id: 'design', name: 'Design file', what: 'Open it here again later, or send it to a colleague.', for: 'You', files: (p) => [{ name: `${p.a.scenario.id}.json`, text: JSON.stringify(designFile(p.replay ?? { ...defaults, design:p.a.design, declared:[...p.declared], shape:p.run.shape, seed:p.run.seed, requests:p.run.requested, evalSeed:p.evals.seed, evalScale:p.evals.scale, terms:{} },p.custom), null, 2) + '\n', kind: 'json' }] },
]
