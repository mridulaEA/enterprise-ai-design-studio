import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { scenarios } from '../src/catalog'
import { fresh } from '../src/design'
import type { Custom } from '../src/custom'

const entry = '/#/lab/knowledge'

async function field(page: Page, name: string, value: number) {
  const input = page.getByRole('spinbutton', { name, exact: true })
  await input.fill(String(value))
  await input.press('Enter')
  await expect(input).toHaveValue(String(value))
}

async function exportFile(page: Page, name: string) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name, exact: true }).click(),
  ])
  return readFile(await file.path(), 'utf8')
}

async function quotesFromCsv(page: Page) {
  const csv = await exportFile(page, 'Export CSV')
  const [headers, ...data] = csv
    .trim()
    .split(/\r?\n/)
    .map((line) => line.slice(1, -1).split('","'))
  expect(data).toHaveLength(5)
  expect(new Set(headers).size).toBe(headers.length)
  return data.map((values) => {
    expect(values).toHaveLength(headers.length)
    return Object.fromEntries(headers.map((key, i) => [key, values[i]]))
  })
}

test('simulate a repeatable sample, page and filter its records, then inspect the selected trace', async ({
  page,
}) => {
  await page.goto(entry)
  await expect(page.getByRole('link', { name: 'Data simulation' })).toHaveAttribute('aria-current', 'page')
  await field(page, 'Records', 32)
  await field(page, 'Seed', 17)
  await field(page, 'Unsafe inputs %', 25)
  await page.getByLabel('Traffic profile').selectOption('Ramp')
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(8)
  await expect(rows.first()).toContainText('REQ-0001')
  await page.getByRole('button', { name: 'Next records' }).click()
  await expect(rows.first()).toContainText('REQ-0009')
  await page.getByLabel('Filter records').selectOption('Unsafe inputs')
  await expect(rows).toHaveCount(8)
  await expect(page.getByRole('button', { name: 'Previous records' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Next records' })).toBeDisabled()
  await expect(rows.filter({ hasText: 'Unsafe' })).toHaveCount(8)
  // Exports contain the complete sample even when the current table view is filtered.
  const csv = await exportFile(page, 'Data CSV')
  expect(csv.trim().split(/\r?\n/)).toHaveLength(33)
  const run = JSON.parse(await exportFile(page, 'Run JSON'))
  expect(run).toMatchObject({
    scenario: 'knowledge',
    simulated: true,
    inputs: { seed: 17, size: 32, profile: 'Ramp' },
  })
  expect(run.rows).toHaveLength(32)
  expect(Object.keys(run.rows[0].input).length).toBeGreaterThan(1)
  expect(csv).toContain('Synthetic input JSON')
  await rows.first().getByText('View record').click()
  await expect(rows.first().locator('pre')).toContainText(Object.keys(run.rows[0].input)[0])
  expect(run.rows[0].load).toBe(0.5)
  expect(run.rows[31].load).toBe(2)
  await page.getByRole('button', { name: 'Run new sample' }).click()
  await expect(page.getByLabel('Seed')).toHaveValue('18')
  await field(page, 'Seed', 17)
  expect(JSON.parse(await exportFile(page, 'Run JSON')).rows).toEqual(run.rows)
  const link = rows.nth(2).getByRole('button')
  const id = await link.innerText()
  await link.click()
  await expect(page).toHaveURL(/#\/lab\/knowledge\/observe$/)
  await expect(page.getByLabel('Trace ID')).toHaveValue(id)
  await page.getByText('Inspect synthetic input').click()
  await expect(page.locator('.sample-input pre')).toContainText(Object.keys(run.rows[0].input)[0])
  await expect(page.getByRole('heading', { name: new RegExp(id) })).toBeVisible()
  await expect(page.locator('.spans .span')).toHaveCount(run.architecture.nodes.length)
  await expect(page.locator('.spans .span').filter({ hasText: 'LLM inference' })).toContainText('Skipped')
  const bar = page.locator('.histogram button').first()
  await bar.click()
  await expect(page.getByLabel('Trace ID')).toHaveValue('REQ-0001')
  await page.getByLabel('Trace ID').selectOption('REQ-0032')
  await expect(page.getByRole('heading', { name: /REQ-0032/ })).toBeVisible()
})

test('AI evals distinguish safe refusals from unsafe responses and link failures to observability', async ({
  page,
}) => {
  await page.goto(entry)
  await field(page, 'Records', 12)
  await field(page, 'Unsafe inputs %', 100)
  await page.getByRole('link', { name: 'AI evals' }).click()
  await expect(page.getByRole('heading', { name: 'AI evaluation' })).toBeVisible()
  await expect(page.locator('.lab-status')).toHaveText('Review needed')
  await expect(page.locator('.lab-view')).toContainText('Untested')
  const safety = page.getByRole('row', { name: /Unsafe inputs blocked/ })
  await expect(safety.getByRole('cell')).toHaveText(['Unsafe inputs blocked', '100%', '100%', '100%'])
  await page.getByRole('switch', { name: 'Guardrails' }).uncheck()
  await expect(page.locator('.lab-status')).toHaveText('Review needed')
  await expect(safety.getByRole('cell')).toHaveText(['Unsafe inputs blocked', '100%', '0%', '100%'])
  await expect(page.getByRole('heading', { name: '12 failed checks' })).toBeVisible()
  await page.getByRole('button', { name: /Inspect trace/ }).click()
  await expect(page.getByRole('heading', { name: 'Request traces' })).toBeVisible()
  await expect(page.getByText('Unsafe input allowed', { exact: true })).toBeVisible()
  await expect(page.locator('.lab-view')).toContainText('Some unsafe inputs lack a confirmed block')
  await page.getByRole('button', { name: 'Reset experiment' }).click()
  await expect(page.getByRole('switch', { name: 'Guardrails' })).toBeChecked()
  await page.getByLabel('Failure injection').selectOption('Model outage')
  await expect(page.locator('.lab-view')).toContainText('Service failures occurred')
  await page.getByRole('link', { name: 'Data simulation' }).click()
  await page.getByLabel('Filter records').selectOption('Service failures')
  await expect(page.locator('tbody tr').first()).toContainText('Service failure')
  await page.getByRole('switch', { name: 'Standby model failover' }).check()
  await expect(page.getByText('No records match this filter.')).toBeVisible()
})

test('FinOps reprices five deployments, applies and undoes savings, and exports comparable costs', async ({
  page,
}) => {
  await page.goto(entry)
  await page.getByRole('link', { name: 'FinOps', exact: true }).click()
  const summary = page.locator('.fo-summary')
  const provider = page.getByLabel('Cloud provider')
  await expect(summary).toContainText('$830.80')
  await expect(summary).toContainText('$0.55')
  await expect(page.locator('.fo-row:not(.fo-labels)')).toHaveCount(5)
  await provider.selectOption('Hybrid')
  await expect(page.locator('.fo-active')).toContainText('Hybrid')
  await expect(summary).toContainText('$991.80')
  await page.getByRole('button', { name: 'Use Cloud agnostic' }).click()
  await expect(provider).toHaveValue('Cloud agnostic')
  await expect(summary).toContainText('$875.80')
  await page.getByRole('button', { name: 'Use Azure' }).click()
  await page.getByRole('button', { name: /Apply .*30% cache/ }).click()
  await expect(summary).toContainText('$778.08')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(summary).toContainText('$830.80')
  const quotes = await quotesFromCsv(page)
  expect(quotes.map((row) => row.deployment).sort()).toEqual([
    'AWS',
    'Azure',
    'Cloud agnostic',
    'GCP',
    'Hybrid',
  ])
  expect(quotes.filter((row) => row.current === 'true')).toHaveLength(1)
  const current = quotes.find((row) => row.current === 'true')!
  expect(current.deployment).toBe('Azure')
  expect(Number(current.monthly_usd)).toBe(830.8)
  expect(Number(current.usd_per_1000_successes)).toBeCloseTo(830.8 / 1500, 7)
  await expect(page.locator('.finops')).toContainText('Synthetic rates (workshop-usd-v1)')
  expect(current).toMatchObject({
    rate_basis: 'synthetic',
    rate_card: 'workshop-usd-v1',
    period_days: '30',
    model_rate_source: 'src/engine.ts#models',
    input_usd_per_million_tokens: '0.15',
    output_usd_per_million_tokens: '0.6',
    usd_per_million_predictions: '',
    driver_label: 'Vector queries / request',
    driver_rate_source: 'src/architecture.ts#operations',
    service_factor_source: 'src/engine.ts#providerFactors',
    driver_usd_per_million_units: '2.5',
    driver_fixed_usd_30d: '8',
  })
  for (const row of quotes) {
    const variable = (Number(row.monthly_units) * Number(row.driver_usd_per_million_units)) / 1e6
    expect(variable + Number(row.driver_fixed_usd_30d)).toBeCloseTo(
      Number(row[row.driver_node + '_usd']),
      2,
    )
  }
  await page.goto('/#/lab/quality/cost')
  await expect(page.locator('.finops')).toContainText('$35.00 per million predictions')
  expect((await quotesFromCsv(page))[0]).toMatchObject({
    input_usd_per_million_tokens: '',
    output_usd_per_million_tokens: '',
    usd_per_million_predictions: '35',
  })
})

test('FinOps quotes match applied prices when a provider change replaces the work driver', async ({
  page,
}) => {
  // The private gateway takes the last slot on this 18-node plan, displacing the ledger.
  const sample: Custom = {
    ...scenarios.find((s) => s.id === 'knowledge')!,
    family: 'Generative AI',
    id: 'custom-testworkdriver',
    title: 'Operations',
    brief: 'Normalize a live queue of alerts for human review under a limit',
    source: 'Weather',
    action: 'Audit',
    users: 50000,
    requests: 5,
    budget: 1000,
    latency: 100,
    origin: 'Local planner',
    review: 'Synthetic test',
  }
  const draft = fresh(sample)
  draft.config.failover = true
  draft.config.driverUnits = 0.01
  await page.addInitScript((d) => {
    localStorage.setItem('forma-1:created', JSON.stringify([d.custom]))
    localStorage.setItem('forma-1:draft:' + d.id, JSON.stringify(d))
  }, draft)
  await page.goto('/#/lab/' + sample.id + '/cost')
  const units = page.getByRole('spinbutton', { name: 'Work units per call' })
  await expect(units).toHaveValue('0.01')
  const quotes = await quotesFromCsv(page)
  expect(quotes.find((q) => q.deployment === 'AWS')).toMatchObject({
    driver_node: 'ledger',
    driver_units_source: 'override',
    units_per_call: '0.01',
  })
  const hybrid = quotes.find((q) => q.deployment === 'Hybrid')!
  expect(hybrid).toMatchObject({
    driver_node: 'transform',
    driver_units_source: 'local plan',
    units_per_call: '1',
  })
  await page.getByRole('button', { name: 'Use Hybrid' }).click()
  await expect(units).toHaveValue('1')
  const applied = (await quotesFromCsv(page)).find((q) => q.current === 'true')!
  expect(applied.deployment).toBe('Hybrid')
  expect(applied.monthly_usd).toBe(hybrid.monthly_usd)
  expect(applied.monthly_units).toBe(hybrid.monthly_units)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(units).toHaveValue('0.01')
})

test('changing industry keeps the lab tab and restores scenario-specific experiment settings', async ({
  page,
}) => {
  await page.goto(entry)
  await field(page, 'Seed', 712)
  await page.getByRole('link', { name: 'Observability' }).click()
  await page.getByLabel('Industry').selectOption('Cloud operations')
  await expect(page.getByLabel('Use case')).toHaveValue('allocation')
  await expect(page.getByLabel('Seed')).toHaveValue('42')
  await page.getByLabel('Use case').selectOption('Accelerator reservation planning')
  await expect(page).toHaveURL(/#\/lab\/accelerator\/observe$/)
  await expect(page.getByLabel('Prediction model')).toBeVisible()
  await field(page, 'Seed', 333)
  await page.reload()
  await expect(page.getByLabel('Seed')).toHaveValue('333')
  await page.getByLabel('Industry').selectOption('Cross-industry')
  await expect(page.getByLabel('Use case')).toHaveValue('knowledge')
  await expect(page.getByLabel('Seed')).toHaveValue('712')
  await expect(page.getByRole('link', { name: 'Open architecture' })).toHaveAttribute(
    'href',
    '#/studio/knowledge',
  )
})

test('all four lab views fit phone and tablet widths', async ({ page }) => {
  await page.goto(entry)
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 860 })
    for (const [name, title] of [
      ['Data simulation', 'Simulated requests'],
      ['AI evals', 'AI evaluation'],
      ['Observability', 'Request traces'],
      ['FinOps', 'FinOps'],
    ]) {
      const link = page.getByRole('link', { name, exact: true })
      await link.click()
      await expect(link).toHaveAttribute('aria-current', 'page')
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
      await expect
        .poll(() =>
          page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth)),
        )
        .toBeLessThanOrEqual(width)
      await expect
        .poll(() => page.locator('.lab-view').evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeLessThanOrEqual(1)
    }
  }
})

test('scenario rules, individual component outages and cost drivers can be exercised live', async ({
  page,
}) => {
  await page.goto('/#/lab/knowledge/evals')
  await expect(page.getByText('27 of 27 required reviews routed')).toBeVisible()
  await page.getByRole('button', { name: 'Simulate missed reviews' }).click()
  await expect(page.getByText('0 of 27 required reviews routed')).toBeVisible()
  await expect(page.getByText('Required review skipped', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Restore review routing' }).click()
  await page.getByRole('link', { name: 'Observability' }).click()
  await page.getByLabel('Component outage').selectOption('vector')
  await expect(page.locator('.lab-view')).toContainText('Vector store is offline')
  await expect(page.locator('.lab-view')).toContainText('Failure at Vector store')
  const run = JSON.parse(await exportFile(page, 'Run JSON'))
  const failed = run.rows.find((r: { stoppedAt: string }) => r.stoppedAt === 'vector')
  expect(failed.spans.rerank).toBe(0)
  expect(failed.spans.model).toBe(0)
  await page.getByRole('link', { name: 'FinOps', exact: true }).click()
  const csv = await exportFile(page, 'Export CSV')
  const [header, ...quotes] = csv
    .trim()
    .split(/\r?\n/)
    .map((row) => row.slice(1, -1).split('","'))
  expect(quotes.map((q) => q[header.indexOf('component_outage')])).toEqual(Array(5).fill('vector'))
  await page.getByLabel('Component outage').selectOption('')
  await page.getByRole('link', { name: 'FinOps', exact: true }).click()
  await field(page, 'Work units per call', 3)
  await expect(page.locator('.fo-summary')).toContainText('$836.80')
  await page.getByRole('button', { name: 'Use plan estimate' }).click()
  await expect(page.locator('.fo-summary')).toContainText('$830.80')
})

test('a workshop traces invalid records, repeats an outage and restores the same sample', async ({
  page,
}) => {
  await page.goto('/#/lab/erasure-proof/evals')
  await page.getByText('Results by check', { exact: true }).click()
  const outcomes = page.getByRole('table', { name: 'Results by check' })
  const invalid = outcomes.getByRole('row', { name: /Invalid input rejected/ })
  await expect(invalid).toContainText('0 / 11')
  await page.getByRole('switch', { name: 'Reject invalid inputs' }).check()
  await expect(invalid).toContainText('11 / 11')
  await expect(page.locator('.lab-status')).toHaveText('Checks passed')
  await page.getByRole('link', { name: 'Observability' }).click()
  const panel = page.getByRole('region', { name: 'Outage replay' })
  await expect(panel).toContainText('receipt lookup')
  await panel.getByRole('button', { name: 'Run outage' }).click()
  await expect(page.getByLabel('Component outage')).toHaveValue('tool')
  await expect(panel).toContainText('179 additional failures')
  const run = JSON.parse(await exportFile(page, 'Run JSON'))
  expect(run.outageComparison).toMatchObject({
    node: 'tool',
    additionalFailures: 179,
    failuresWithoutOutage: 0,
  })
  await panel.getByRole('button', { name: /View REQ-/ }).click()
  await expect(page.getByLabel('Trace ID')).toHaveValue(run.outageComparison.firstAffected)
  await panel.getByRole('button', { name: 'Restore component' }).click()
  await expect(page.getByLabel('Component outage')).toHaveValue('')
  await expect(page.getByLabel('Seed')).toHaveValue('42')
  await expect(page.locator('.lab-kpis')).toContainText('0 failed requests')
})
