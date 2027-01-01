/** Packs files into a zip, without compression. Small, and every computer can open the result. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
export const crc32 = (bytes: Uint8Array): number => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

export function zip(files: { name: string; text: string; data?: Uint8Array }[], now = new Date()): Uint8Array<ArrayBuffer> {
  const text = new TextEncoder(), parts: Uint8Array[] = [], index: Uint8Array[] = []
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = (Math.max(0, now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  // Each field is a number and how many bytes it takes, smallest byte first.
  const record = (...fields: [value: number, bytes: 2 | 4][]) => { const out = new Uint8Array(fields.reduce((n, f) => n + f[1], 0)), view = new DataView(out.buffer); let at = 0; for (const [value, bytes] of fields) { if (bytes === 2) view.setUint16(at, value, true); else view.setUint32(at, value, true); at += bytes } return out }
  let at = 0
  for (const f of files) {
    const name = text.encode(f.name), body = f.data ?? text.encode(f.text), sum = crc32(body)
    const same: [number, 2 | 4][] = [[20, 2], [0x0800, 2], [0, 2], [time, 2], [date, 2], [sum, 4], [body.length, 4], [body.length, 4], [name.length, 2], [0, 2]] // 0x0800: names are UTF-8
    const head = record([0x04034b50, 4], ...same)
    index.push(record([0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), name)
    parts.push(head, name, body); at += head.length + name.length + body.length
  }
  const size = index.reduce((n, p) => n + p.length, 0)
  const all = [...parts, ...index, record([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])]
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let to = 0
  for (const p of all) { out.set(p, to); to += p.length }
  return out
}
