// Static assets with an optional same-origin, server-side design agent.
import { handleAgent } from './agent.mjs'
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
  '.txt': 'text/plain; charset=utf-8',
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
    "default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  )
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'same-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  // The names of these files change with their content, so a browser can keep them. Everything else is asked for each time.
  const lasting = file && /^\/assets\/.+-[\w-]{8}\.\w+$/.test(url)
  res.setHeader('Cache-Control', lasting ? 'private, max-age=31536000, immutable' : 'no-store')
  if (url === '/api/design' || url === '/api/evaluate') {
    void handleAgent(req, res).catch(() => {
      if (!res.headersSent) res.writeHead(500)
      res.end()
    })
    return
  }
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
// Only this machine can reach it, unless the operator opens it up. A container does that in its Dockerfile.
server.listen(port, process.env.HOST ?? '127.0.0.1', () =>
  console.log('Forma is listening on port ' + port),
)
