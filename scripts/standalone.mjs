// Run after npm run build. Optionally supply an output path relative to the current directory.
import { readFileSync, writeFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const output = resolve(process.argv[2] ?? 'forma-offline.html')
const types = {
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.webp': 'image/webp',
}
function asset(url, base = dist) {
  const path = resolve(url.startsWith('/') ? dist : base, url.replace(/^\//, ''))
  if (!path.startsWith(dist)) throw Error('Expected a local build asset, received ' + url)
  return path
}

const embedded = new Map()
function dataURI(path) {
  if (!embedded.has(path)) {
    const mime = types[extname(path)]
    if (!mime) throw Error('Unsupported offline asset ' + path)
    embedded.set(path, 'data:' + mime + ';base64,' + readFileSync(path).toString('base64'))
  }
  return embedded.get(path)
}

const icon = dataURI(asset('/forma.svg'))
const source = readFileSync(asset('index.html'), 'utf8')
let scripts = 0
let styles = 0
// Always return bundle contents from callbacks so $&, $1 and other replacement
// patterns in minified code survive without being interpreted by String.replace.
const html = source
  .replace(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi, (_, href) => {
    styles++
    const path = asset(href)
    const css = readFileSync(path, 'utf8').replace(
      /url\(\s*["']?([^"'\s)]+)["']?\s*\)/gi,
      (original, url) => {
        if (/^(data:|#)/i.test(url)) return original
        return 'url("' + dataURI(asset(url, resolve(path, '..'))) + '")'
      },
    )
    return '<style>' + css.replace(/<\/style/gi, (tag) => '<\\/' + tag.slice(2)) + '</style>'
  })
  .replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (_, src) => {
    scripts++
    const js = readFileSync(asset(src), 'utf8').replace(/<\/script/gi, (tag) => '<\\/' + tag.slice(2))
    return '<script type="module">' + js + '</script>'
  })
  .replaceAll('/forma.svg', () => icon)

if (
  !scripts ||
  !styles ||
  /(?:href|src)=["']\/assets\//i.test(html) ||
  /\/assets\/[^"'\s()]+\.(?:woff2?|js|css)\b/i.test(html)
) {
  throw Error('Incomplete offline bundle. Check the dist entry point and rebuild.')
}
const notices = readFileSync(asset('third-party-notices.txt'), 'utf8')
writeFileSync(output, html + '\n<!--\n' + notices + '\n-->\n', 'utf8')
console.log(
  'Wrote',
  output,
  'with',
  scripts,
  'script(s),',
  styles,
  'stylesheet(s) and',
  embedded.size,
  'embedded assets.',
)
