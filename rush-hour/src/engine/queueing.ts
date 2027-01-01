/** The chance that a new arrival has to wait when `slots` servers carry `load` erlangs (Erlang C). */
export function chanceOfWaiting(slots: number, load: number): number {
  if (load <= 0) return 0
  if (load >= slots) return 1
  // Expand the inverse Erlang B recurrence backwards from the busiest state.
  // Stop once Erlang C rounds below machine precision, or the remaining
  // decreasing terms cannot change the sum. This also handles huge fleets.
  const spare = (slots - load) / slots
  const count = Math.floor(slots)
  let term = 1, sum = 0
  for (let offset = 0; offset < count; offset++) {
    const ratio = (count - offset) / load
    term *= ratio
    sum += term
    if (spare * sum > 1 / Number.EPSILON) return 0
    if (ratio < 1 && term <= sum * Number.EPSILON * (1 - ratio)) break
  }
  return 1 / (1 + spare * sum)
}
/** Average and slow-end waiting time, in the unit of `service`. Endless when the load is more than the slots can carry. */
export function waiting(slots: number, load: number, service: number): { chance: number; mean: number; p95: number } {
  if (slots <= 0) return { chance: 0, mean: 0, p95: 0 }
  if (load >= slots) return { chance: 1, mean: Infinity, p95: Infinity }
  const chance = chanceOfWaiting(slots, load)
  const spare = slots - load
  return { chance, mean: (chance * service) / spare, p95: chance > 0.05 ? (service / spare) * Math.log(chance / 0.05) : 0 }
}
