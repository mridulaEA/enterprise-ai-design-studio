export type PlanNode = { id: string; label: string; after: string[] }
export type Blueprint = {
  nodes: PlanNode[]
  schema: { category: string; choices: string[]; measure: string; min: number; max: number }
  evaluation: {
    name: string
    field: 'measure' | 'category'
    operator: 'gte' | 'lte' | 'equals'
    value: number | string
    action: string
  }
  finops: { node: string; driver: string; units: number }
  monitoring: { node: string; signal: string; thresholdMs: number }
}
export const specialists: readonly string[]
export function readBlueprint(raw: unknown): Blueprint
export function readGraph(raw: unknown): PlanNode[]
export function readPolicy(raw: unknown): Pick<Blueprint, 'schema' | 'evaluation'>
