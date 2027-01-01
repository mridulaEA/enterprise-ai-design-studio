/** The chance that a new arrival has to wait when `slots` servers carry `load` erlangs (Erlang C). */
export function chanceOfWaiting(slots: number, load: number): number {
  if (load <= 0) return 0
  if (load >= slots) return 1
  let inverse = 1
  for (let i = 1; i <= slots; i++) inverse = 1 + (inverse * i) / load
  const blocked = 1 / inverse
  const busy = load / slots
  return blocked / (1 - busy * (1 - blocked))
}
/** Average and slow-end waiting time, in the unit of `service`. Endless when the load is more than the slots can carry. */
export function waiting(slots: number, load: number, service: number): { chance: number; mean: number; p95: number } {
  if (slots <= 0) return { chance: 0, mean: 0, p95: 0 }
  if (load >= slots) return { chance: 1, mean: Infinity, p95: Infinity }
  const chance = chanceOfWaiting(slots, load)
  const spare = slots - load
  return { chance, mean: (chance * service) / spare, p95: chance > 0.05 ? (service / spare) * Math.log(chance / 0.05) : 0 }
}
