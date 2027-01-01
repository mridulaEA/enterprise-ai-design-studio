import { test, expect } from '@playwright/test'
import { scenarios } from '../src/catalog'

test('combine topic, industry, level and keyword filters, then open a matching brief', async ({ page }) => {
  await page.goto('/#/scenarios')
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(scenarios.length)
  await page.getByRole('button', { name: 'Agents', exact: true }).click()
  await page.getByLabel('Industry').selectOption('Banking')
  await page.getByLabel('Level').selectOption('Advanced')
  await page.getByLabel('Search scenarios').fill('invoice')
  await expect(cards).toHaveCount(1)
  await expect(cards.getByRole('heading')).toHaveText('Invoice approval workflow')
  await page.getByLabel('Level').selectOption('Foundation')
  await expect(page.getByText('No scenarios found')).toBeVisible()
  await page.getByRole('button', { name: 'Clear all filters' }).click()
  await expect(cards).toHaveCount(scenarios.length)
  await page.getByLabel('Search scenarios').fill('invoice')
  await cards.getByRole('link', { name: 'View brief' }).click()
  await expect(page.getByRole('dialog')).toContainText('Invoice approval workflow')
})

test('match a description and parse notebook cells locally without running them or using outputs', async ({
  page,
}) => {
  await page.goto('/#/scenarios')
  await page.getByRole('button', { name: 'Match a scenario' }).click()
  const matches = page.locator('#lib-matcher a')
  await page
    .getByLabel('Describe your use case')
    .fill('Check supplier invoices against purchase orders before payment approval')
  await page.getByRole('button', { name: 'Find matches' }).click()
  await expect(matches.first()).toContainText('Invoice approval workflow')

  const upload = page.getByLabel('Notebook', { exact: true })
  const file = { name: 'sample.ipynb', mimeType: 'application/json' }
  await upload.setInputFiles({ ...file, buffer: Buffer.from('{') })
  await expect(page.getByRole('alert')).toContainText('valid .ipynb')
  const notebook = {
    cells: [
      {
        cell_type: 'code',
        source: ['localStorage.setItem("syntheticMarker", "ran")'],
        outputs: [{ text: 'Invoice approval workflow' }],
      },
      { cell_type: 'markdown', source: 'Customer churn prediction using sklearn' },
    ],
  }
  const sent: string[] = []
  page.on('request', (request) => sent.push(request.url() + (request.postData() ?? '')))
  await upload.setInputFiles({ ...file, buffer: Buffer.from(JSON.stringify(notebook)) })
  await expect(matches.first()).toContainText('Subscription retention planning')
  await expect(page.locator('#lib-matcher')).not.toContainText('Invoice approval workflow')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('syntheticMarker')
  expect(sent.join(' ')).not.toContain('syntheticMarker')
})

test('save a personalized path and reflect completed walkthroughs in both views', async ({ page }) => {
  await page.goto('/#/path')
  await page.getByLabel('Length').selectOption('3 scenarios')
  await page.getByLabel('Industry').selectOption('Banking')
  await page.getByLabel('Topic').selectOption('Agents')
  await page.getByLabel('Experience').selectOption('Advanced')
  await page.getByLabel('Priority').selectOption('Privacy and governance')
  await page.getByLabel('Intent').selectOption('Lead an architecture review')
  await page.reload()
  await expect(page.getByLabel('Industry')).toHaveValue('Banking')
  await expect(page.getByRole('listitem')).toHaveCount(3)
  await expect(page.getByRole('listitem').first()).toContainText('Invoice approval workflow')
  await page.getByRole('link', { name: 'Start path' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Invoice approval workflow')
  for (let i = 0; i < 3; i++) await dialog.getByRole('button', { name: 'Next' }).click()
  await dialog.getByRole('button', { name: 'Finish walkthrough' }).click()
  const nav = page.getByRole('navigation')
  await nav.getByText('Learning path').click()
  await expect(page.getByRole('status')).toContainText('1 of 3 complete')
  await nav.getByText('Scenarios').click()
  await page.getByLabel('Progress').selectOption('Walkthrough complete')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('article')).toContainText('Invoice approval workflow')
})

test('library, matcher and path fit phone and tablet widths', async ({ page }) => {
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 830 })
    await page.goto('/#/scenarios')
    await page.getByRole('button', { name: 'Match a scenario' }).click()
    await expect(page.getByLabel('Describe your use case')).toBeVisible()
    expect(await page.locator('main').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('navigation').getByText('Learning path').click()
    await expect(page.getByRole('link', { name: 'Start path' })).toBeVisible()
    expect(await page.locator('main').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width)
  }
})
