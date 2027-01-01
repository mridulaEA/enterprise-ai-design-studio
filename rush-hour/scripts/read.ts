/**
 * Reads a brief or a repository on the command line, the same way the page does.
 *
 *   npm run read -- brief.pdf          the requirements in it, and the design that fits
 *   npm run read -- path/to/repo       its parts, what is missing, and what to fix. Ends with 1 when something must be fixed now
 *   npm run read -- repo.zip --json    the same, as data
 *
 * Nothing is run, and nothing is sent anywhere.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { describe } from '../src/engine/describe.ts'
import { TARGETS } from '../src/engine/exports.ts'
import { MOST, answers, asks, gather, gist, readRepo, SKIP, TOPICS } from '../src/engine/intake.ts'
import { assess, newDesign, secs, usd } from '../src/engine/model.ts'
import { readDocument, unzip, Unreadable, type Entry } from '../src/engine/reader.ts'
import { simulate } from '../src/engine/simulate.ts'
import { patternById } from '../src/library/patterns.ts'

const args = process.argv.slice(2), path = args.find((a) => !a.startsWith('--')), json = args.includes('--json')
const bytes = (p: string) => new Uint8Array(readFileSync(p))
const MET = { yes: 'yes   ', part: 'partly', no: 'not yet', ask: 'decide' }

/** Every file under a folder, past what was installed or built. Links are not followed. */
function* walk(root: string, at = root): Generator<Entry> {
  for (const f of readdirSync(at, { withFileTypes: true })) {
    const full = join(at, f.name), path = relative(root, full).replaceAll('\\', '/')
    if (f.isDirectory()) { if (!SKIP.test(`${path}/`)) yield* walk(root, full) } else if (f.isFile()) yield { path, size: statSync(full).size, read: async () => bytes(full) }
  }
}
async function repository(list: Entry[], label: string): Promise<number> {
  const { files, skipped } = await gather(list)
  if (!files.length) throw new Unreadable('There is no code in there that can be read.')
  const r = readRepo(files, skipped, label), bad = r.smells.filter((s) => s.severity === 'high').length
  if (json) { console.log(JSON.stringify(r, null, 2)); return bad ? 1 : 0 }
  console.log(`\n${r.name}\n${r.about}\n\n${r.read} files read, ${r.skipped} left out. ${r.pieces.length ? `It looks like: ${patternById.get(r.pattern)!.name.toLowerCase()}.` : 'No part of an AI system was recognised.'}`)
  if (r.pieces.length) console.log(`\nParts\n${r.pieces.map((p) => `  ${p.name.padEnd(30)} ${p.path}:${p.line}`).join('\n')}`)
  if (r.missing.length) console.log(`\nNot there\n${r.missing.map((m) => `  ${m.name.padEnd(22)} ${m.why}`).join('\n')}`)
  console.log(`\n${r.smells.length ? 'To look at' : 'Nothing stands out. That only means these simple checks found nothing.'}`)
  for (const s of r.smells) console.log(`  ${{ high: 'FIX NOW ', medium: 'fix soon', low: 'look at ' }[s.severity]}  ${s.title}\n            ${s.path}${s.line ? `:${s.line}` : ''}   ${s.fix}`)
  console.log(bad ? `\n${bad} ${bad === 1 ? 'thing has' : 'things have'} to be fixed now.` : '\nNothing has to be fixed today.')
  return bad ? 1 : 0
}
async function brief(name: string, file: Uint8Array<ArrayBuffer>): Promise<number> {
  const doc = await readDocument(name, file), list = asks(doc), d = describe(gist(doc)), s = { ...d.scenario, id: 'mine-brief' }, p = patternById.get(s.pattern)!, design = newDesign(s, p, d.target ?? 'aws', d.area ?? 'us', 'aws'), a = assess(s, p, design), run = simulate(s, p, design), by = answers(list, a, run)
  if (json) { console.log(JSON.stringify({ title: s.title, pages: doc.pages.length, ...(doc.note ? { note: doc.note } : {}), found: d.found, missing: d.missing, kind: p.id, platform: design.target, requirements: by.map((x) => ({ ...x.ask, answered: x.met, by: x.by })) }, null, 2)); return 0 }
  console.log(`\n${s.title}\n${s.line}\n\n${doc.kind}, ${doc.pages.length} pages. It fits: ${p.name.toLowerCase()}, on ${TARGETS[design.target]}. About ${usd(a.tech)} a month, and 95 in 100 within ${secs(run.p95)}.`)
  if (doc.note) console.log(`\n${doc.note}`)
  if (d.missing.length) console.log(`\nNot said\n${d.missing.map((m) => `  ${m}`).join('\n')}`)
  console.log(`\n${list.length} requirements, and what the first design does about each${list.length >= MOST ? '. That is the most it follows, so later ones are left out' : ''}`)
  for (const x of by) console.log(`  ${x.ask.id.padEnd(8)} ${MET[x.met].padEnd(8)} ${x.ask.text}\n${' '.repeat(20)}Page ${x.ask.page}, ${TOPICS[x.ask.topic].toLowerCase()}. ${x.by}`)
  return 0
}

try {
  if (!path) { console.log('Give it a brief or a repository:\n  npm run read -- brief.pdf\n  npm run read -- path/to/repo\n  npm run read -- repo.zip --json'); process.exit(2) }
  const folder = statSync(path).isDirectory(), file = folder ? null : bytes(path)
  // A zip is either a Word, PowerPoint or Excel file, or a repository.
  const code = file && /\.zip$/i.test(path) ? unzip(file) : null
  process.exitCode = folder ? await repository([...walk(path)], basename(join(process.cwd(), path))) : code ? await repository(code, basename(path)) : await brief(basename(path), file!)
} catch (e) {
  console.error(e instanceof Unreadable ? e.message : (e as { code?: string }).code === 'ENOENT' ? `There is nothing at ${path}.` : e)
  process.exitCode = 2
}
