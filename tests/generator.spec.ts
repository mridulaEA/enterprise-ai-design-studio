import { scenarios } from '../src/catalog'
import { defaults } from '../src/engine'
import { localBlueprint } from '../src/localAgents'
import { test, expect } from '@playwright/test'

test('all fifty reference topics and custom designs remain independently selectable', async ({ page }) => {
  await page.goto('/#/scenarios')
  const scope = page.getByLabel('Catalog', { exact: true })
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(scenarios.length)
  await scope.selectOption('Reference topics')
  await expect(cards).toHaveCount(50)
  await scope.selectOption('Enterprise additions')
  await expect(cards).toHaveCount(scenarios.filter((s) => !s.reference).length)
  const brief = 'Predict late delivery of synthetic cargo and notify the dispatcher.'
  const out: string[] = []
  page.on('request', (request) => out.push(request.url() + (request.postData() ?? '')))
  await page.getByRole('button', { name: 'New design' }).click()
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: 'Live agent' }).click()
  await expect(modal.getByRole('button', { name: 'Send to live agent' })).toBeDisabled()
  await modal.getByRole('button', { name: 'Local planner' }).click()
  await modal.getByLabel('Business requirement').fill(brief)
  await modal.getByLabel('Deployment').selectOption('Hybrid')
  await modal.getByLabel('AI pattern').selectOption('ML')
  await modal.getByRole('button', { name: 'Generate design' }).click()
  await expect(modal).toContainText('configurations compared')
  await modal.getByRole('button', { name: 'Add to studio' }).click()
  await expect(page).toHaveURL(/studio\/custom-/)
  await expect(page.getByLabel('Cloud provider')).toHaveValue('Hybrid')
  await page.reload()
  await expect(page.getByLabel('Cloud provider')).toHaveValue('Hybrid')
  await page.getByRole('navigation').getByText('Scenarios').click()
  await scope.selectOption('My scenarios')
  await expect(cards).toHaveCount(1)
  await cards.getByRole('link', { name: 'View brief' }).click()
  await expect(modal).toContainText(brief)
  expect(out.join(' ')).not.toContain(brief)
})

test('live generation sends a brief only on request and previews the reviewed design', async ({ page }) => {
  const posts: unknown[] = []
  await page.route('**/api/design', async (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({ json: { available: true, model: 'sample-gateway' } })
    posts.push(route.request().postDataJSON())
    return route.fulfill({
      json: {
        blueprint: localBlueprint(scenarios[1], defaults(scenarios[1])),
        scenario: {
          title: 'Shipment exception triage',
          brief: 'Investigate delayed cargo.',
          source: 'Dispatch events',
          action: 'Escalate',
          metric: 'Precision',
          risk: 'Missed departure',
          test: 'Escalate a late shipment',
          stages: [
            'Identify the operator',
            'Load the manifest',
            'Score the shipment',
            'Record the outcome',
          ],
        },
        review: 'Route disputed alerts to a human.',
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'New design' }).click()
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: 'Live agent' }).click()
  await expect(modal).toContainText('sample-gateway')
  const brief = 'Triage delivery exceptions using synthetic data.'
  await modal.getByLabel('Business requirement').fill(brief)
  await modal.getByLabel('Deployment').selectOption('Cloud agnostic')
  expect(posts).toHaveLength(0)
  await modal.getByRole('button', { name: 'Send to live agent' }).click()
  await expect(modal).toContainText('Route disputed alerts to a human.')
  await expect(modal).toContainText('Shipment exception triage')
  expect(posts).toEqual([expect.objectContaining({ brief, provider: 'Cloud agnostic' })])
  await modal.getByRole('button', { name: 'Add to studio' }).click()
  await expect(page.getByLabel('Cloud provider')).toHaveValue('Cloud agnostic')
})

test('regenerate a catalog design from edited requirements locally without a model', async ({ page }) => {
  await page.goto('/#/studio/knowledge')
  const audio = page.locator('.diagram [data-node="transcribe"]')
  await expect(audio).toHaveCount(0)
  await page.getByRole('button', { name: 'Design agents' }).click()
  const d = page.getByRole('dialog')
  await d
    .getByLabel('Business requirement')
    .fill('Transcribe audio recordings for the policy library and use time codes when citing answers.')
  await d.getByRole('button', { name: 'Generate architecture' }).click()
  await d.getByRole('button', { name: 'Apply architecture' }).click()
  await expect(audio).toHaveCount(1)
  await page.reload()
  await expect(audio).toHaveCount(1)
  await page.getByRole('link', { name: 'View brief' }).click()
  await expect(d).toContainText('Transcribe audio recordings')
})
