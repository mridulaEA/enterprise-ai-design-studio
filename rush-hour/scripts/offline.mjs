/**
 * Folds the finished build into one HTML file that opens from a folder, an email or a USB stick, with no server.
 *   npm run offline
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist'), at = (f) => join(dist, f)
let html = readFileSync(at('index.html'), 'utf8')
const fonts = (css) => css.replace(/url\((?:\.\/)?([^)'"]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(dist, 'assets', f.split('/').pop())).toString('base64')})`)
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${fonts(readFileSync(at(f), 'utf8'))}</style>`)
html = html.replace(/<link rel="modulepreload"[^>]*>/g, '')
const scripts = []
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, f) => { scripts.push(readFileSync(at(f), 'utf8')); return '' })
if (scripts.length !== 1 || readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.js')).length !== 1) throw new Error('The build made more than one script, so it cannot be folded into one file')
// A closing tag inside the code would end the script early.
const licences = readFileSync(at('licences.txt'), 'utf8').replace(/<\/(script)/gi, '<\\/$1')
html = html.replace('</body>', () => `<script type="text/plain" id="licences">${licences}</script>\n<script type="module">${scripts[0].replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}</script>\n</body>`)
if (/(?:src|href)="\.\//.test(html)) throw new Error('Something in the page still points at a separate file')
writeFileSync(join(root, 'rush-hour.html'), html)
console.log(`rush-hour.html is ready, ${(html.length / 1e6).toFixed(1)} MB. Open it in any browser.`)
