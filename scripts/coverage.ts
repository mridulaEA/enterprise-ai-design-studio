import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { scenarios, type Scenario } from '../src/catalog'
import { controls, goals } from '../src/design'
import { defaults, simulate } from '../src/engine'

const index = new URL('../docs/page-index.csv', import.meta.url)
const output = new URL('../docs/coverage.md', import.meta.url)

// The audit CSV uses a UTF-8 BOM, quoted commas and doubled quotes.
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
  assert(!quoted, 'Unclosed quote in page inventory')
  const [headers, ...body] = rows
  return body.map((values, i) => {
    assert.equal(values.length, headers.length, 'Invalid CSV record ' + (i + 2))
    return Object.fromEntries(headers.map((key, n) => [key, values[n]])) as Record<string, string>
  })
}

const rows = parseCSV(readFileSync(index, 'utf8'))
const byURL = new Map(rows.map((r) => [r.url, r]))
assert.equal(rows.length, 152, 'Review the source inventory size')
assert.equal(byURL.size, rows.length, 'Duplicate URL in the source inventory')
const briefs = rows.filter((r) => r.page === 'Brief')
const additions = scenarios.filter((s) => !s.reference)
const matched = scenarios.filter((s) => s.reference)
const bySlug = new Map(matched.map((s) => [s.reference, s]))
assert.equal(briefs.length, 50)
assert.equal(matched.length, briefs.length)
assert.equal(additions.length, 50)
assert.equal(scenarios.length, 100)
assert.equal(bySlug.size, matched.length, 'Two cases use the same reference')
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

const pairs = briefs.map((brief) => {
  const slug = new URL(brief.url).pathname.split('/').pop()
  assert(slug, 'Missing reference slug for ' + brief.id)
  const scenario = bySlug.get(slug)
  assert(scenario, 'Unmatched reference topic ' + slug)
  const walk = byURL.get(brief.url + '/build')
  const lab = byURL.get(brief.url + '/lab2')
  assert(walk?.page === 'Walkthrough' && lab?.page === 'Simulator', 'Missing reference screen for ' + slug)
  assert(brief.case === walk.case && brief.case === lab.case, 'Inconsistent case labels for ' + slug)
  assert(Number(walk.listed_steps) > 0 && Number(lab.listed_challenges) > 0)
  return { brief, walk, lab, scenario }
})
assert.equal(new Set(pairs.map((p) => p.scenario.id)).size, matched.length, 'Incomplete topic mapping')
const steps = pairs.reduce((n, p) => n + Number(p.walk.listed_steps), 0)
const exercises = pairs.reduce((n, p) => n + Number(p.lab.listed_challenges), 0)
const cell = (s: string) => s.replaceAll('|', '\\|').replace(/\s+/g, ' ').trim()
const routes = (s: Scenario) =>
  ['', '/brief', '/build'].map((suffix) => '`/#/studio/' + s.id + suffix + '`').join('<br>')
const doc = [
  '# Scenario coverage',
  '',
  '**' +
    pairs.length +
    ' of ' +
    briefs.length +
    ' reference topics mapped** across ' +
    scenarios.length +
    ' independent workshop designs. The remaining ' +
    additions.length +
    ' designs extend the catalog with additional enterprise use cases. Together the tables list all ' +
    scenarios.length * 3 +
    ' studio paths.',
  '',
  'The [page inventory](page-index.csv) records the public routes. Each topic below matches the final segment of a public brief URL to the `reference` field in the [studio catalog](../src/catalog.ts). The [site review](reference-audit.md) explains the sign-in boundary and other limits of the inspection.',
  '',
  '## How to read the mapping',
  '',
  '- **Scope.** The original screens advertise ' +
    steps +
    ' walkthrough steps and ' +
    exercises +
    ' challenges. Those counts describe the reference site. This mapping tracks subject coverage only. Individual exercises, component options, prices and account behavior differ.',
  '- **Architecture.** The local planner generates a component graph from each use case and its constraints. The coverage check compares the directed component connections after sorting, independently of labels. See [the generated graph inventory](architectures.md).',
  '- **Walkthrough.** Each case has four written stages covering identity and access, data and context, decision flow, and quality and operations.',
  '- **Practice.** Five challenges are shared across designs. Exercise peak demand, restore capacity, interrupt the primary model, verify failover and complete a review with evidence for eight controls. Business success measures are proposed targets for a separate evaluation. The simulator estimates capacity, cost and latency.',
  '- **Navigation.** Append a studio path below to the running app origin. The three paths in each row open the simulator, brief and guided build in that order. The links in the first column lead to the public reference site.',
  '',
  '## Reference topics and studio designs',
  '',
  '| Public topic and source screens | Studio use case | Proposed success measure | Studio paths |',
  '| --- | --- | --- | --- |',
  ...pairs.map(
    ({ brief, walk, lab, scenario: s }) =>
      '| [' +
      brief.id +
      ' · ' +
      cell(brief.case) +
      '](' +
      brief.url +
      ')<br>[' +
      walk.listed_steps +
      ' steps](' +
      walk.url +
      ') · [' +
      lab.listed_challenges +
      ' challenges](' +
      lab.url +
      ') | **' +
      cell(s.title) +
      '**<br>' +
      cell(s.brief) +
      ' | ' +
      cell(s.metric) +
      ' | ' +
      routes(s) +
      ' |',
  ),
  '',
  '## Additional enterprise designs',
  '',
  'These designs have no assigned reference slug. Some share an industry or design pattern with the mapped topics.',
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
  'After installing the project dependencies, run `node_modules/.bin/tsx scripts/coverage.ts` from the project root. Add `--check` to verify the saved document without rewriting it. The script checks the local inventory and catalog, including unique routes and references, associated screens, counts and required content. It makes no network requests.',
  '',
].join('\n')

if (process.argv.includes('--check')) {
  assert(readFileSync(output, 'utf8') === doc, 'Regenerate docs/coverage.md with scripts/coverage.ts')
} else {
  writeFileSync(output, doc)
}
console.log(
  pairs.length +
    ' matched topics, ' +
    additions.length +
    ' additions, ' +
    scenarios.length * 3 +
    ' studio paths.',
)
