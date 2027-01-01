import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { scenarios } from '../src/catalog'
import { condition } from '../src/architecture'
import { defaults, simulate } from '../src/engine'
import { details } from '../src/design'
import { workshops } from '../src/workshops'
import { compareOutage, experiment, initialLab } from '../src/experiments'
import { exampleRecord } from '../src/records'

const output = new URL('../docs/architectures.md', import.meta.url)
const n = (value: number, digits = 0) =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const money = (value: number) => '$' + n(value, 2)
const count = (value: number, unit: string) => n(value) + ' ' + unit + (value === 1 ? '' : 's')
const code = (text: string) => '`' + text + '`'
const row = (...cells: string[]) =>
  '| ' + cells.map((cell) => cell.replaceAll('|', '\\|').replace(/\s+/g, ' ')).join(' | ') + ' |'
const url = 'http://localhost:3000/#/'
const graphKeys = new Set<string>()
const anchors = new Set<string>()
const cases = scenarios.map((s, index) => {
  const c = defaults(s)
  const r = simulate(s, c)
  const a = r.architecture
  const map = details(s, c)
  const number = String(index + 1).padStart(3, '0')
  const heading = number + ' ' + s.title
  // Titles in the catalog use only these characters. Keep GitHub heading anchors stable.
  assert.match(heading, /^[A-Za-z0-9 -]+$/)
  assert.match(s.id, /^[a-z0-9-]+$/)
  const anchor = heading.toLowerCase().replaceAll(' ', '-')
  assert(!anchors.has(anchor), 'Duplicate anchor ' + anchor)
  anchors.add(anchor)
  graphKeys.add(
    a.edges
      .map(([source, target]) => source + '>' + target)
      .sort()
      .join('|'),
  )

  const ids = new Set<string>()
  const components = a.nodes.map(({ id, label, after }) => {
    assert(!ids.has(id) && after.every((parent) => ids.has(parent)), 'Invalid dependency in ' + s.id)
    ids.add(id)
    const p = r.parts[id]
    return row(
      code(id),
      label,
      map[id][1],
      after.length ? after.map(code).join(', ') : 'Start',
      n(p.util, 1) + '%',
      money(p.cost),
      n(p.ms, 2),
    )
  })
  const costs = a.keys.reduce((sum, id) => sum + r.parts[id].cost, 0)
  assert.equal(Math.round(100 * costs), Math.round(100 * r.cost), 'Component spend for ' + s.id)
  const criticalMs = r.critical.reduce((sum, id) => sum + r.parts[id].ms, 0)
  assert(Math.abs(criticalMs - r.latency) < 0.00001, 'Critical path time for ' + s.id)
  const summary = row(
    number,
    '[' + s.title + '](#' + anchor + ')',
    s.industry,
    s.family,
    n(a.nodes.length),
    n(c.users * c.requests),
    money(r.cost),
    n(r.latency, 1),
  )
  const { schema, evaluation, finops, monitoring } = a
  const studio = url + 'studio/' + s.id
  const lab = url + 'lab/' + s.id + '/'
  const links = [
    '[Studio](' + studio + ')',
    '[Brief](' + studio + '/brief)',
    '[Walkthrough](' + studio + '/build)',
    '[Data](' + lab + 'data)',
    '[Evals](' + lab + 'evals)',
    '[Observability](' + lab + 'observe)',
    '[FinOps](' + lab + 'cost)',
    '[Back to index](#scenario-index)',
  ]
  const sample = exampleRecord(s, 42, 0, false, false, false, schema)
  const data =
    code(schema.category) +
    ' takes ' +
    schema.choices.map(code).join(', ') +
    '. ' +
    code(schema.measure) +
    ' ranges from ' +
    n(schema.min) +
    ' to ' +
    n(schema.max) +
    '.'
  const detail = [
    '### ' + heading,
    '',
    links.join(' · '),
    '',
    s.brief,
    '',
    '**' + c.provider + ' · ' + c.model + ' · ' + s.level + '**',
    '',
    n(c.users) +
      ' daily users or producers × ' +
      count(c.requests, 'request') +
      ' each. The design uses ' +
      count(c.replicas, 'service replica') +
      ' and ' +
      count(c.quota, 'quota unit') +
      '. ' +
      'Modeled peak demand reaches ' +
      n(r.rps, 2) +
      ' requests per second.',
    '',
    '| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |',
    '| ---: | ---: | ---: | ---: | --- |',
    row(
      money(r.cost),
      money(c.budget),
      n(r.latency, 2) + ' ms',
      n(c.latency) + ' ms',
      code(r.bottleneck) + ' · ' + n(r.util, 1) + '%',
    ),
    '',
    '**Critical path**',
    '',
    r.critical.map(code).join(' → '),
    '',
    '<details>',
    '<summary>Directed flow and component estimates · ' +
      a.nodes.length +
      ' components · ' +
      a.edges.length +
      ' dependencies</summary>',
    '',
    '| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |',
    '| --- | --- | --- | --- | ---: | ---: | ---: |',
    ...components,
    '',
    '</details>',
    '',
    '- **Synthetic inputs.** ' + data,
    '- **Sample record.** ' + code(JSON.stringify(sample)),
    '- **Evaluation.** ' + evaluation.name + ' · ' + code(condition(a)) + '. ' + evaluation.action,
    '- **FinOps.** ' +
      code(finops.node) +
      ' · ' +
      finops.driver +
      ' × ' +
      r.expense.units +
      '. ' +
      n(r.expense.volume) +
      ' monthly units × ' +
      money(r.expense.rate) +
      ' per million + ' +
      money(r.expense.setup) +
      ' fixed = ' +
      money(r.parts[finops.node].cost) +
      '.',
    '- **Monitoring.** ' +
      code(monitoring.node) +
      ' · ' +
      monitoring.signal +
      ' · Alert above ' +
      n(monitoring.thresholdMs) +
      ' ms.',
    '- **Acceptance exercise.** ' + s.test,
    '- **Business target.** ' + s.metric + '.',
    '',
  ]
  return { summary, detail }
})
assert.equal(cases.length, scenarios.length, 'Check the built-in design count')
assert.equal(graphKeys.size, cases.length, 'Two cases have the same directed dependency structure')
const doc = [
  '# Architecture inventory',
  '',
  '**' +
    cases.length +
    ' scenarios · ' +
    graphKeys.size +
    ' distinct dependency graphs · ' +
    new Set(scenarios.map((s) => s.industry)).size +
    ' industries and domains**',
  '',
  'Select a design in the index to inspect its critical path, expand the full dependency table or open a lab. ' +
    'The studio and lab links use [the local server](../README.md#run-locally) on port 3000. ' +
    'For another host, use the same path beginning with ' +
    code('/#/') +
    '. Browser drafts may differ from these defaults.',
  '',
  '## Reading the estimates',
  '',
  '- The baseline uses the catalog settings at 1× load. USD totals cover 30 days of offered demand. All prices and latency estimates are illustrative. Verify them with the provider and load tests before planning deployment.',
  '- Each row in a directed flow waits for its listed predecessors. The critical path is the longest chain of dependencies. Concurrent branches overlap, so their durations do not add directly to p95. Displayed values are rounded.',
  '- Each synthetic sample uses seed 42, row 1, and no injected faults. A matching evaluation rule identifies a record for review. Business targets need independent evidence.',
  '- FinOps highlights one variable cost driver per case. Its monthly volume reflects the modeled path, including any applicable cache misses. The component table includes the remaining charges.',
  '',
  '[Model assumptions](model.md) · [Experiment guide](experiments.md) · [Coverage](coverage.md) · [Planning rules](../src/localAgents.ts) · [Simulator](../src/engine.ts)',
  '',
  '## Scenario index',
  '',
  '| # | Design | Industry | Family | Nodes | Requests/day | 30-day USD | p95 (ms) |',
  '| ---: | --- | --- | --- | ---: | ---: | ---: | ---: |',
  ...cases.map((item) => item.summary),
  '',
  '## Designs',
  '',
  ...cases.flatMap((item) => item.detail),
  '## Regenerate the inventory',
  '',
  'From the project root, run ' +
    code('node_modules/.bin/tsx scripts/architectures.ts') +
    ' after changing the catalog, pricing, planning rules or simulator. Add ' +
    code('--check') +
    ' to detect stale output without rewriting it. The check compares sorted directed edges independently of labels and reconciles component spend and critical path timing for every case.',
  '',
].join('\n')

const exercises = new URL('../docs/field-exercises.md', import.meta.url)
const exerciseDoc = [
  '# Incident workshops',
  '',
  'Choose **Scenarios → Catalog → Incident workshops**. Open **Simulate → Observability** and select **Run outage**. Follow the first affected request to see where the trace stops. Restore the component and check the same request again. The recovery instructions describe evidence a real operator would need.',
  '',
  'Each link uses the [local server](../README.md#run-locally). Start from a clean design on Azure with steady traffic, seed 42 and 200 attempts. Both passes reuse the same input records and traffic. Existing service failures do not count toward the additional failures. The monthly figures use illustrative rates for the entire design.',
  '',
  row('Scenario', 'Industry', 'Component offline', 'Additional failures / 200', 'FinOps driver', '30 days'),
  row('---', '---', '---', '---:', '---', '---:'),
  ...workshops.map((s) => {
    const c = { ...defaults(s), nodeFault: s.incident.node }
    const a = simulate(s, c).architecture
    const run = experiment(s, c, initialLab)
    const replay = compareOutage(s, c, initialLab, run)
    assert(replay && replay.additionalFailures > 0, 'Inactive workshop fault ' + s.id)
    return row(
      '[' + s.title + '](' + url + 'lab/' + s.id + '/observe)',
      s.industry,
      a.byId[s.incident.node].label,
      String(replay.additionalFailures),
      a.finops.driver,
      money(simulate(s, defaults(s)).cost),
    )
  }),
  '',
  '## What to check before restoring service',
  '',
  'In **AI evals**, open **Results by check** to distinguish invalid records from failed calls. Enable **Reject invalid inputs** and repeat the experiment. The injected faults in the source data remain visible. Only the simulated response changes.',
  '',
  ...workshops.flatMap((s) => {
    const a = simulate(s, defaults(s)).architecture
    return [
      '### ' + s.title,
      '',
      s.brief,
      '',
      '- **Review rule** · ' + code(condition(a)) + '. ' + s.rule.action,
      '- **Watch** · ' +
        a.monitoring.signal +
        ' above ' +
        a.monitoring.thresholdMs +
        ' ms. Check the affected request even when this signal has no samples.',
      '- **Recovery** · ' + s.incident.recovery,
      '- **Independent acceptance test** · ' + s.test,
      '- **Proposed business target** · ' + s.metric + '.',
      '',
    ]
  }),
  'The outage comparison covers service availability. It cannot establish business correctness, queue recovery time or provider charges. Validate those separately with the people responsible for each workflow.',
  '',
].join('\n')

if (process.argv.includes('--check')) {
  assert.equal(readFileSync(exercises, 'utf8'), exerciseDoc, 'Regenerate docs/field-exercises.md')
  assert(
    readFileSync(output, 'utf8') === doc,
    'Regenerate docs/architectures.md with scripts/architectures.ts',
  )
} else {
  writeFileSync(output, doc)
  writeFileSync(exercises, exerciseDoc)
}
console.log(
  cases.length + ' scenario baselines and ' + graphKeys.size + ' distinct directed graphs verified.',
)
