/** Small seeded random source. The same seed always gives the same run. */
export class Random {
  private s: number
  constructor(seed: number) { this.s = (seed * 2654435761) >>> 0 || 1 }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0
    let t = this.s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  chance(p: number) { return this.next() < p }
  exponential(mean: number) { return -Math.log(1 - this.next()) * mean }
  normal() { return Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(2 * Math.PI * this.next()) }
  /** Service times: always positive, with the given mean and spread. */
  gamma(mean: number, cv: number): number {
    if (cv <= 0 || mean <= 0) return mean
    const k = 1 / (cv * cv)
    const d = (k < 1 ? k + 1 : k) - 1 / 3, c = 1 / Math.sqrt(9 * d)
    for (;;) {
      const x = this.normal(), v = (1 + c * x) ** 3
      if (v <= 0) continue
      const u = this.next()
      if (Math.log(1 - u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return (k < 1 ? d * v * this.next() ** (1 / k) : d * v) * (mean / k)
    }
  }
  poisson(mean: number): number {
    if (mean <= 0) return 0
    const limit = Math.exp(-mean)
    let n = 0, p = this.next()
    while (p > limit) { n++; p *= this.next() }
    return n
  }
  triangular(low: number, mode: number, high: number): number {
    if (high <= low) return mode
    const u = this.next(), cut = (mode - low) / (high - low)
    return u < cut ? low + Math.sqrt(u * (high - low) * (mode - low)) : high - Math.sqrt((1 - u) * (high - low) * (high - mode))
  }
}
/** Nearest-rank percentile of a list that is already sorted. */
export const rank = (sorted: number[], p: number) => (sorted.length === 0 ? 0 : sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))]!)
export const sorted = (a: number[]) => [...a].sort((x, y) => x - y)
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
