// Run with npm run check:pages. Exercise the built files at a project URL
// without starting an API server or sending any test traffic to GitHub.
import { chromium, expect } from '@playwright/test'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const root = resolve('dist-pages')
const base = 'https://forma.test/enterprise-ai-design-studio/'
const files = new Map<string, string>()
for (const relative of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
  const name = relative.split(sep).join('/')
  if (name === 'assets') continue
  // Keep source files, source maps and unintended public/ files out of the site.
  expect(name).toMatch(
    /^(?:index\.html|\.nojekyll|CNAME|forma\.svg|third-party-notices\.txt|assets\/[\w.-]+\.(?:js|css|woff2))$/,
  )
  files.set(base + name, resolve(root, relative))
}
for (const name of ['index.html', '.nojekyll', 'CNAME', 'forma.svg', 'third-party-notices.txt'])
  expect(files.has(base + name), 'Missing Pages file ' + name).toBe(true)
// Without this file, a release would take the site off its own address.
expect(readFileSync(resolve(root, 'CNAME'), 'utf8').trim()).toBe('studio.enterpriseaitech.com')
files.set(base, files.get(base + 'index.html')!)

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  const unexpected: string[] = []
  page.on('pageerror', (e) => unexpected.push(e.message))
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    url.hash = ''
    const file = files.get(url.href)
    if (file && request.method() === 'GET') return route.fulfill({ path: file })
    unexpected.push(request.method() + ' ' + url.href)
    return route.abort()
  })

  await page.goto(base)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Enterprise knowledge assistant')
  await expect(page.getByRole('link', { name: 'Rush Hour studio' })).toHaveAttribute('href', './rush-hour/')
  await expect(page.locator('.diagram [data-node="model"]')).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('img')
        .first()
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0)
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Help', exact: true }).first().click()
  await expect(dialog).toContainText('This GitHub Pages edition runs entirely in your browser')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'New design', exact: true }).click()
  await expect(dialog.getByText('Browser only', { exact: true })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Live agent' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Design agents', exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Live agent' })).toHaveCount(0)
  await dialog
    .getByLabel('Business requirement')
    .fill('Extract invoice totals from receipts and route exceptions to a human reviewer.')
  await dialog.getByRole('button', { name: 'Generate architecture' }).click()
  await dialog.getByRole('button', { name: 'Apply architecture' }).click()
  const ocr = page.locator('.diagram [data-node="ocr"]')
  await expect(ocr).toBeVisible()
  await page.reload()
  await expect(ocr).toBeVisible()

  await page.goto(base + '#/lab/supply/evals')
  await page.reload()
  await page.getByLabel('Component outage').selectOption('approval')
  await expect(page.getByText(/^0 of [1-9]\d* required reviews routed$/)).toBeVisible()
  await page.getByRole('link', { name: 'FinOps', exact: true }).click()
  await expect(page.locator('.fo-row:not(.fo-labels)')).toHaveCount(5)
  await page.goto(base + '#/scenarios')
  await page.getByLabel('Catalog', { exact: true }).selectOption('Incident workshops')
  await expect(page.getByRole('article')).toHaveCount(12)
  await page.getByLabel('Industry').selectOption('Semiconductors')
  await page.getByRole('link', { name: 'Simulate', exact: true }).click()
  await page.getByRole('link', { name: 'Observability', exact: true }).click()
  await page.getByRole('button', { name: 'Run outage' }).click()
  await expect(page.getByLabel('Component outage')).toHaveValue('feature')
  await page.getByRole('button', { name: 'Restore component' }).click()
  await expect(page.getByLabel('Component outage')).toHaveValue('')
  expect(unexpected).toEqual([])
  console.log(
    'Pages build passed project-path, local generation, reload, approval outage and provider checks.',
  )
} finally {
  await browser.close()
}
