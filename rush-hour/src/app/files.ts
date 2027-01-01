import { gather, inOrder, readRepo, SKIP, type RepoReading } from '../engine/intake.ts'
import { unzip, Unreadable, type Entry } from '../engine/reader.ts'

/** Getting files into the page. Nothing here sends a file anywhere. */
const entry = (f: File, path = f.webkitRelativePath || f.name): Entry => ({ path, size: f.size, read: async () => new Uint8Array(await f.arrayBuffer()) })
export const fromList = (l: Iterable<File>): Entry[] => Array.from(l, (f) => entry(f))

interface Spot { isFile: boolean; isDirectory: boolean; fullPath: string; file(ok: (f: File) => void, no: (e: unknown) => void): void; createReader(): { readEntries(ok: (e: Spot[]) => void, no: (e: unknown) => void): void } }
/** A dropped folder arrives as a tree. This walks it, past everything that was installed or built. Call it while the drop is still happening. */
export function fromDrop(d: DataTransfer): Promise<Entry[]> {
  const top = Array.from(d.items, (i) => (i as unknown as { webkitGetAsEntry?: () => Spot | null }).webkitGetAsEntry?.() ?? null).filter((x): x is Spot => !!x), plain = fromList(d.files), out: Entry[] = []
  if (!top.some((x) => x.isDirectory)) return Promise.resolve(plain)
  const walk = async (s: Spot): Promise<void> => {
    const path = s.fullPath.replace(/^\//, '')
    if (out.length > 20000 || (path.includes('/') && SKIP.test(`${path}/`))) return
    if (s.isFile) { out.push(entry(await new Promise<File>((ok, no) => s.file(ok, no)), path)); return }
    // Each call gives the next hundred or so, until there are none left.
    const r = s.createReader()
    for (;;) { const some = await new Promise<Spot[]>((ok, no) => r.readEntries(ok, no)); if (!some.length) return; for (const x of some) await walk(x) }
  }
  return (async () => { for (const s of top) await walk(s); return out })()
}

export const HOSTED = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(?:tree|blob)\/([^?#]+))?\/?(?:[?#].*)?$/i
const MOST_WEB = 260
/** Asks for the files of a public repository, one by one, straight from where it is kept. */
export async function fromAddress(address: string, say: (text: string) => void): Promise<{ label: string; list: Entry[] }> {
  const m = HOSTED.exec(address.trim())
  if (!m) throw new Unreadable('That is not the address of a repository on GitHub. For any other host, download it as a zip and choose that.')
  const [, owner, name, branch] = m, at = (branch ?? '').split('/')[0] || 'HEAD'
  say('Asking for the list of files…')
  const r = await fetch(`https://api.github.com/repos/${owner}/${name}/git/trees/${encodeURIComponent(at)}?recursive=1`).catch(() => null)
  if (!r) throw new Unreadable('GitHub could not be reached from this page. Download the repository as a zip and choose that instead.')
  if (r.status === 404) throw new Unreadable('There is no public repository at that address. For a private one, download it as a zip and choose that.')
  if (r.status === 403 || r.status === 429) throw new Unreadable('GitHub lets each address ask about 60 times an hour, and that is used up. Wait a while, or download a zip and choose that.')
  if (!r.ok) throw new Unreadable(`GitHub answered with an error (${r.status}). Download the repository as a zip and choose that instead.`)
  const tree = ((await r.json()) as { tree?: { path: string; type: string; size?: number }[] }).tree ?? [], files = tree.filter((f) => f.type === 'blob').map((f) => ({ path: f.path, size: f.size ?? 0 }))
  const good = inOrder(files, MOST_WEB), got = new Map<string, Uint8Array<ArrayBuffer>>(), none = new Uint8Array(0)
  let next = 0, done = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < good.length) {
      const f = good[next++]!, x = await fetch(`https://raw.githubusercontent.com/${owner}/${name}/${encodeURIComponent(at)}/${f.path.split('/').map(encodeURIComponent).join('/')}`).catch(() => null)
      if (x?.ok) got.set(f.path, new Uint8Array(await x.arrayBuffer()))
      say(`Reading file ${++done} of ${good.length}…`)
    }
  }))
  if (good.length && !got.size) throw new Unreadable('The list of files arrived, but the files did not. Download the repository as a zip and choose that instead.')
  return { label: name!, list: files.map((f) => ({ path: f.path, size: got.has(f.path) ? f.size : 0, read: async () => got.get(f.path) ?? none })) }
}
/** A zip, a folder or loose files, read as one system. */
export async function readAll(list: Entry[], label = ''): Promise<RepoReading> {
  const one = list.length === 1 && /\.zip$/i.test(list[0]!.path) ? list[0]! : null
  if (one && one.size > 300e6) throw new Unreadable('That zip is over 300 MB. Leave out the data and the installed packages, and try again.')
  const all = one ? unzip(await one.read()) : list, { files, skipped } = await gather(all)
  if (!files.length) throw new Unreadable('There is no code in there that can be read.')
  return readRepo(files, skipped, label || (one ? one.path : ''))
}
