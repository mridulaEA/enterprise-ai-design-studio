import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test, { type TestContext } from 'node:test'

const built = '/assets/index-A1b2C3d4.js'
async function freePort() {
  const probe = createServer().listen(0)
  await once(probe, 'listening')
  const { port } = probe.address() as AddressInfo
  probe.close()
  await once(probe, 'close')
  return String(port)
}
/** Runs the real server over a page and one built file of its own, so no build is needed and none is touched. */
async function start(t: TestContext, env: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'forma-server-'))
  for (const file of ['server.mjs', 'agent.mjs', 'telemetry.mjs', 'blueprint.mjs'])
    copyFileSync(fileURLToPath(new URL('../' + file, import.meta.url)), join(dir, file))
  mkdirSync(join(dir, 'dist/assets'), { recursive: true })
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html>')
  writeFileSync(join(dir, 'dist' + built), '')
  const port = await freePort()
  const { HOST: _, ...rest } = process.env
  const app = spawn(process.execPath, [join(dir, 'server.mjs')], { env: { ...rest, PORT: port, ...env } })
  t.after(async () => {
    app.kill()
    await once(app, 'exit')
    rmSync(dir, { recursive: true, force: true })
  })
  await once(app.stdout, 'data')
  return port
}

test('a browser keeps built files, and asks for pages and answers each time', async (t) => {
  const at = 'http://127.0.0.1:' + (await start(t))
  const cache = async (path: string) => (await fetch(at + path)).headers.get('cache-control')
  assert.equal(await cache(built), 'private, max-age=31536000, immutable')
  for (const path of ['/', '/index.html', '/api/design', '/assets/index-Missing1.js'])
    assert.equal(await cache(path), 'no-store', path)
})

test('no other site can show the studio in a frame', async (t) => {
  const page = await fetch('http://127.0.0.1:' + (await start(t)))
  assert.match(page.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
})

test('only this machine can reach the server until the operator opens it up', async (t) => {
  const outside = Object.values(networkInterfaces())
    .flat()
    .find((x) => x?.family === 'IPv4' && !x.internal)?.address
  if (!outside) return t.skip('this machine has no other address')
  const reach = async (port: string) =>
    (await fetch('http://' + outside + ':' + port).catch(() => null))?.status ?? 'closed'
  assert.equal(await reach(await start(t)), 'closed')
  assert.equal(await reach(await start(t, { HOST: '0.0.0.0' })), 200)
})
