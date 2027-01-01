// Run from rush-hour after npm run build. Uses the root project's Playwright installation.
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
const server = await preview({
  configFile: false,
  build: { outDir: process.env.RUSH_DIST ?? 'dist' },
  preview: { host: '127.0.0.1', port: 0, strictPort: true },
})
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
let browser
const errors = []
const context = async () => {
  const c = await browser.newContext({ viewport: { width: 1420, height: 1000 }, reducedMotion: 'reduce' })
  c.setDefaultTimeout(45000)
  c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  await c.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
  return c
}
const page = async (c, path) => {
  const p = await c.newPage()
  await p.goto(url + '#' + path)
  await p.locator('main h1').first().waitFor()
  return p
}
const btn = (p, name) => p.getByRole('button', { name, exact: true })
const run = async (p) => {
  await p.locator('#panel .facts .status').first().waitFor()
  return [
    await p.locator('.console select').inputValue(),
    ...(await p.locator('#panel .facts .status').allTextContents()),
  ]
}
const file = async (p) => {
  await p.locator('#tab-export').click()
  await p.locator('.exports li button').filter({ hasText: 'Design file' }).click()
  const [d] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: /^Save .*\.json$/ }).click(),
  ])
  return readFile(await d.path(), 'utf8')
}
const open = async (p, raw) => {
  await p.locator('#design-code').fill(raw)
  await btn(p, 'Open it').click()
  await p.locator('#tab-run[aria-selected=true]').waitFor()
}
const saved = (p) =>
  p.evaluate(
    () =>
      JSON.parse(localStorage.getItem('rush-hour:1'))?.slots?.['bank-dispute']?.saved?.map((x) => x.name) ??
      [],
  )
try {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const c = await context()
  const active = await page(c, 'lab--bank-dispute--compare'),
    stale = await page(c, 'studio--draw')
  await active.locator('#version-name').fill('Retain me')
  await btn(active, 'Save this version').click()
  await active.waitForFunction(() => localStorage.getItem('rush-hour:1')?.includes('Retain me'))
  await active.close({ runBeforeUnload: true })
  assert.deepEqual(await saved(stale), ['Retain me'])
  await stale.close({ runBeforeUnload: true })
  const p = await page(c, 'lab--bank-dispute--compare')
  assert.deepEqual(await saved(p), ['Retain me'])
  for (let i = 2; i <= 12; i++) await btn(p, 'Save this version').click()
  assert.ok(await btn(p, 'Save this version').isDisabled())
  assert.equal(await p.getByText('Retain me', { exact: true }).count(), 1)
  console.log('PASS stale tab and version cap')
  await p.locator('#tab-run').click()
  await btn(p, 'Run for longer').click()
  const long = await run(p)
  const savedLong = await file(p)
  assert.equal(JSON.parse(savedLong).requests, 6000)
  await p.reload()
  await p.locator('#tab-run').click()
  assert.deepEqual(await run(p), long)
  assert.equal((await saved(p)).length, 12)
  console.log('PASS long run survives tabs and reload', long)
  await p.goto(url + '#lab--bank-fraud')
  const concurrent = await page(c, 'lab--bank-fraud')
  await p.getByLabel('Traffic', { exact: true }).selectOption('spike')
  const spike = await run(p),
    json = await file(p)
  assert.equal(JSON.parse(json).shape, 'spike')
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('rush-hour:1'))?.slots?.['bank-fraud']?.shape === 'spike',
  )
  await concurrent.getByLabel('Traffic', { exact: true }).selectOption('ramp')
  await concurrent.getByRole('alert').filter({ hasText: 'another tab' }).waitFor()
  assert.equal(JSON.parse(await file(concurrent)).shape, 'ramp')
  await concurrent.close({ runBeforeUnload: true })
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.getItem('rush-hour:1')).slots['bank-fraud'].shape),
    'spike',
  )
  console.log('PASS simultaneous edits preserve disk and allow a separate download')
  await p.getByLabel('Traffic', { exact: true }).selectOption('steady')
  await open(p, json)
  assert.deepEqual(await run(p), spike)
  console.log('PASS spike replay', spike)
  await p.locator('#tab-cost').click()
  await btn(p, 'Look for savings').click()
  await p.getByLabel('Traffic', { exact: true }).selectOption('day')
  await btn(p, 'Look for savings').waitFor()
  assert.equal(await p.getByRole('heading', { name: 'Safe to take' }).count(), 0)
  console.log('PASS traffic change discards earlier savings search')
  await p.goto(url + '#studio--draw')
  await p.locator('#draw-name').fill('Test custom drawing')
  await p.getByRole('button', { name: /Run my design/ }).click()
  await btn(p, 'Share design file').waitFor()
  assert.equal(await btn(p, 'Copy link').count(), 0)
  const custom = await file(p),
    initial = p.url().split('--')[1]
  await open(p, custom)
  assert.notEqual(p.url().split('--')[1], initial)
  const fresh = await context(),
    q = await page(fresh, 'lab--bank-dispute--export')
  await open(q, custom)
  assert.equal(await q.locator('main h1').textContent(), 'Test custom drawing')
  await q.reload()
  await btn(q, 'Share design file').waitFor()
  assert.equal(await q.locator('main h1').textContent(), 'Test custom drawing')
  console.log('PASS drawing reopened as a copy and in clean storage')
  await q.goto(url + '#studio--draw')
  const code = Buffer.from(JSON.stringify({ s: 'bank-dispute', t: 'aws', h: 'spike' })).toString('hex')
  await q.goto(url + '#open--' + code)
  await q.getByLabel('Traffic', { exact: true }).selectOption('steady')
  await q.goBack()
  await q.locator('#draw-name').waitFor()
  assert.equal(q.url(), url + '#studio--draw')
  console.log('PASS Back consumes a shared link only once')
  const pinned = { llm: 'bedrock-haiku-5-5' }
  const link = Buffer.from(JSON.stringify({ s: 'bank-dispute', t: 'aws', p: pinned })).toString('hex')
  await q.goto(url + '#open--' + link)
  await q.locator('#tab-compare').click()
  await q.locator('.rows li.on button').click()
  assert.deepEqual(JSON.parse(await file(q)).design.products, pinned)
  console.log('PASS comparing the active platform keeps chosen products')
  await c.close()
  await fresh.close()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
