import { defaults, simulate } from '../src/engine'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { scenarios } from '../src/catalog'
test('load changes, failure recovery, tuning and persistence', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  await expect(button('Healthy')).toBeVisible()
  await expect(page.locator('.metrics')).toContainText('$831')
  await button('5×').click()
  await expect(button('Overloaded')).toBeVisible()
  await expect(page.locator('.counter')).toHaveText('1/5')
  await button('Advanced settings').click()
  await page.getByLabel('Service replicas').fill('12')
  await page.getByLabel('Model quota multiplier').fill('5')
  await button('Done').click()
  await expect(button('Healthy')).toBeVisible()
  await page.getByLabel('Failure injection').selectOption('Model outage')
  await expect(page.locator('.footer')).toContainText('80% errors')
  await page.getByRole('button', { name: /LLM inference/ }).click()
  await dialog.getByRole('switch').check()
  await button('Done').click()
  await expect(page.locator('.counter')).toHaveText('4/5')
  await expect(page.locator('.footer')).toContainText('0% errors')
  await page.reload()
  await expect(page.getByLabel('Failure injection')).toHaveValue('Model outage')
  await button('Reset settings').click()
  await button('Governance').click()
  const evidence = page.locator('.review input')
  for (let i = 0; i < 8; i++) await evidence.nth(i).fill('Workshop check ' + i)
  await expect(page.locator('.counter')).toHaveText('5/5')
  await button('Challenges 5/5').click()
  await expect(page.locator('.row.done')).toHaveCount(5)
  await button('Run simulation').click()
  await expect(dialog).toContainText('Within configured targets', { timeout: 12000 })
  await button('Compare designs').click()
  await expect(page.locator('.inner')).toContainText('No changes yet')
})
test('save, compare, restore and round-trip exported design', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  await page.getByLabel('Cloud provider').selectOption('AWS')
  await button('Save design').click()
  await page.getByLabel('Design name').fill('Workshop A')
  await button('Save version').click()
  await button('Reset settings').click()
  await button('Compare').click()
  await page.getByLabel('Baseline').selectOption({ label: 'Workshop A' })
  await expect(page.locator('.inner')).toContainText('AWS → Azure')
  await button('My designs').click()
  await button('Open').click()
  await expect(page.getByLabel('Cloud provider')).toHaveValue('AWS')
  await button('Export').click()
  const data: Record<string, string> = {}
  for (const format of ['JSON', 'CSV', 'Markdown', 'SVG']) {
    const download = page.waitForEvent('download')
    await dialog.getByRole('button', { name: new RegExp(format) }).click()
    data[format] = await readFile(await (await download).path(), 'utf8')
  }
  expect(JSON.parse(data.JSON).config.provider).toBe('AWS')
  expect(data.CSV.trim().split('\n')).toHaveLength(JSON.parse(data.JSON).architecture.nodes.length + 1)
  expect(data.Markdown).toContain('Amazon Cognito')
  expect(data.SVG).toContain('API Gateway')
  expect(data.SVG).not.toContain('<script')
  await button('Close').click()
  await button('Reset settings').click()
  await button('My designs').click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'design.json', mimeType: 'application/json', buffer: Buffer.from(data.JSON) })
  await expect(page.getByLabel('Cloud provider')).toHaveValue('AWS')
})
test('all studio, walk and brief routes render with distinct scenarios', async ({ page }) => {
  test.setTimeout(240000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  for (const s of scenarios) {
    const route = '/#/studio/' + s.id
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.title)
    const graph = simulate(s, defaults(s)).architecture
    const rendered = page.locator('.diagram .node')
    await expect(rendered).toHaveCount(graph.nodes.length)
    expect(await rendered.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-node')))).toEqual(
      graph.keys,
    )
    await page.goto(route + '/brief')
    await expect(page.getByRole('dialog')).toContainText(s.test)
    await page.goto(route + '/build')
    await expect(page.getByRole('dialog')).toContainText(s.stages[0])
  }
  expect(errors).toEqual([])
})
test('phone and desktop graph fits, theme and zoom controls work', async ({ page }) => {
  await page.goto('/')
  for (const width of [320, 390, 768, 980, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await expect(page.getByRole('button', { name: /Monitoring ·/ })).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(() => {
          const b = document.querySelector('.canvas')!.getBoundingClientRect()
          return (
            document.body.scrollWidth <= window.innerWidth &&
            [...document.querySelectorAll('.node')].every((n) => {
              const rect = n.getBoundingClientRect()
              return (
                rect.left >= b.left && rect.right <= b.right && rect.top >= b.top && rect.bottom <= b.bottom
              )
            })
          )
        }),
      )
      .toEqual(true)
  }
  await page.getByRole('button', { name: 'Light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(page.locator('.zoom')).toContainText('120%')
  await page.getByRole('button', { name: 'Fit view' }).click()
  await expect(page.locator('.zoom')).toContainText('100%')
  await page.getByRole('button', { name: 'Show costs' }).click()
  await expect(page.locator('.node').first()).toContainText('/ mo')
  await page.getByRole('button', { name: 'Full screen' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.expanded')).toHaveCount(0)
})

test('model rate breakdown and alternatives reprice the actual design', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /LLM inference/ }).click()
  const panel = page.getByRole('region', { name: 'Model pricing and alternatives' })
  await expect(panel).toContainText('$388.8')
  await panel.getByRole('button', { name: 'Use GPT-4.1', exact: true }).click()
  await expect(panel).toContainText('$5,184')
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByLabel('Language model')).toHaveValue('GPT-4.1')
  await expect(page.locator('.state')).toHaveText('Review needed')
})

test('malformed saved versions do not prevent opening the studio', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('forma-1:saved', '{}'))
  await page.goto('/#/studio/knowledge')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Enterprise knowledge assistant')
  await page.getByRole('button', { name: 'My designs' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})
