import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { scenarios, type Scenario } from '../src/catalog'
import { controls, goals } from '../src/design'
import { defaults, simulate } from '../src/engine'

const checks = new URL('../docs/adoption-checks.csv', import.meta.url)
const output = new URL('../docs/coverage.md', import.meta.url)

// The list of adoption checks uses quoted commas and doubled quotes.
function parseCSV(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  text =
    text
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .trimEnd() + '\n'
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && (c === ',' || c === '\n')) {
      row.push(field)
      field = ''
      if (c === '\n') {
        rows.push(row)
        row = []
      }
    } else field += c
  }
  assert(!quoted, 'Unclosed quote in the adoption checks')
  const [headers, ...body] = rows
  return body.map((values, i) => {
    assert.equal(values.length, headers.length, 'Invalid CSV record ' + (i + 2))
    return Object.fromEntries(headers.map((key, n) => [key, values[n]])) as Record<string, string>
  })
}

const rows = parseCSV(readFileSync(checks, 'utf8'))
const checkFor = new Map(rows.map((r) => [r.scenario, r.check]))
const topics = scenarios.filter((s) => s.reference)
const additions = scenarios.filter((s) => !s.reference)
assert.equal(topics.length, 50)
assert.equal(additions.length, 62)
assert.equal(scenarios.length, topics.length + additions.length)
assert.equal(new Set(topics.map((s) => s.reference)).size, topics.length, 'Two cases use the same topic')
assert.equal(rows.length, topics.length, 'Every reference topic needs one adoption check')
assert.equal(checkFor.size, rows.length, 'Two adoption checks for one scenario')
for (const s of topics) assert(checkFor.get(s.id)?.trim(), 'Missing adoption check for ' + s.id)
assert.equal(new Set(scenarios.map((s) => s.id)).size, scenarios.length, 'Duplicate studio route')
for (const s of scenarios) {
  assert.match(s.id, /^[a-z0-9-]+$/)
  assert(s.brief.trim() && s.metric.trim(), 'Missing brief or success measure for ' + s.id)
  assert(s.stages.length === 4 && s.stages.every((t) => t.trim()), 'Incomplete stages for ' + s.id)
  const c = defaults(s)
  assert.equal(goals(s, c, simulate(s, c)).length, 5)
}
const graphs = scenarios.map((s) => simulate(s, defaults(s)).architecture)
assert.equal(
  new Set(
    graphs.map((g) =>
      g.edges
        .map((e) => e.join('>'))
        .sort()
        .join('|'),
    ),
  ).size,
  scenarios.length,
  'Repeated baseline topology',
)
assert.equal(controls.length, 8)

const cell = (s: string) => s.replaceAll('|', '\\|').replace(/\s+/g, ' ').trim()
const routes = (s: Scenario) =>
  ['', '/brief', '/build'].map((suffix) => '`/#/studio/' + s.id + suffix + '`').join('<br>')
const doc = [
  '# Scenario coverage',
  '',
  '**' +
    scenarios.length +
    ' independent workshop designs: ' +
    topics.length +
    ' reference topics and ' +
    additions.length +
    ' enterprise additions.** Together the tables list all ' +
    scenarios.length * 3 +
    ' studio paths. In the app, **Scenarios → Catalog** filters by the same two groups, which come from the [studio catalog](../src/catalog.ts).',
  '',
  '## How to read the tables',
  '',
  '- **Architecture.** The local planner generates a component graph from each use case and its constraints. The coverage check compares the directed component connections after sorting, independently of labels. See [the generated graph inventory](architectures.md).',
  '- **Walkthrough.** Each case has four written stages covering identity and access, data and context, decision flow, and quality and operations.',
  '- **Practice.** Five challenges are shared across designs. Exercise peak demand, restore capacity, interrupt the primary model, verify failover and complete a review with evidence for eight controls. Business success measures are proposed targets for a separate evaluation. The simulator estimates capacity, cost and latency.',
  '- **Adoption check.** Each reference topic has one more exercise to run with real components and your own data rules before you rely on the design. The simulator does not perform it.',
  '- **Navigation.** Append a studio path below to the running app origin. The three paths in each row open the simulator, brief and guided build in that order.',
  '',
  '## Reference topics',
  '',
  '| Design and industry | Use case | Proposed success measure | Adoption check | Studio paths |',
  '| --- | --- | --- | --- | --- |',
  ...topics.map(
    (s) =>
      '| **' +
      cell(s.title) +
      '**<br>' +
      cell(s.industry) +
      ' | ' +
      cell(s.brief) +
      ' | ' +
      cell(s.metric) +
      ' | ' +
      cell(checkFor.get(s.id) ?? '') +
      ' | ' +
      routes(s) +
      ' |',
  ),
  '',
  '## Additional enterprise designs',
  '',
  'These designs extend the catalog beyond the reference topics. Some share an industry or design pattern with them.',
  '',
  '| Design and industry | Use case | Proposed success measure | Studio paths |',
  '| --- | --- | --- | --- |',
  ...additions.map(
    (s) =>
      '| **' +
      cell(s.title) +
      '**<br>' +
      cell(s.industry) +
      ' | ' +
      cell(s.brief) +
      ' | ' +
      cell(s.metric) +
      ' | ' +
      routes(s) +
      ' |',
  ),
  '',
  '## Reproduce this document',
  '',
  'After installing the project dependencies, run `node_modules/.bin/tsx scripts/coverage.ts` from the project root. Add `--check` to verify the saved document without rewriting it. The script checks the catalog and the [adoption checks](adoption-checks.csv), including unique routes and topics, counts and required content. It makes no network requests.',
  '',
].join('\n')

if (process.argv.includes('--check')) {
  assert(readFileSync(output, 'utf8') === doc, 'Regenerate docs/coverage.md with scripts/coverage.ts')
} else {
  writeFileSync(output, doc)
}
console.log(
  topics.length +
    ' reference topics, ' +
    additions.length +
    ' additions, ' +
    scenarios.length * 3 +
    ' studio paths.',
)
