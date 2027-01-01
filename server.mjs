// Static preview for the compiled studio. No API, telemetry or user uploads.
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
const root = new URL('./dist/', import.meta.url)
const files = new Map()
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
}
for (const path of readdirSync(root, { recursive: true })) {
  const type = types[extname(path)]
  if (type)
    files.set('/' + path.replaceAll('\\', '/'), { content: readFileSync(new URL(path, root)), type })
}
const server = createServer((req, res) => {
  const url = req.url.split('?')[0]
  const file = files.get(url === '/' ? '/index.html' : url)
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
  )
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('Cache-Control', 'no-store')
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405).end()
    return
  }
  if (!file) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type', file.type)
  res.setHeader('Content-Length', file.content.length)
  res.end(req.method === 'HEAD' ? null : file.content)
})
const port = Number(process.env.PORT ?? 3000)
server.listen(port, process.env.HOST ?? '0.0.0.0', () => console.log('Forma is listening on port ' + port))
