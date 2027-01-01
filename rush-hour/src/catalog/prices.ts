import aws from '../../data/prices/aws.json' with { type: 'json' }
import azure from '../../data/prices/azure.json' with { type: 'json' }
import gcp from '../../data/prices/gcp.json' with { type: 'json' }
import models from '../../data/prices/models.json' with { type: 'json' }
import type { Price } from '../engine/types.ts'

type Row = { what: string; per: string; us?: number; eu?: number; source: string }
type Book = { readOn: string; items: Record<string, Row> }

const from = (book: Book, vendor: string) => (id: string, times = 1, per?: string): Price => {
  const row = book.items[id]
  if (!row) throw new Error(`No ${vendor} price called ${id}`)
  const us = row.us ?? row.eu!
  return { us: us * times, ...(row.eu === undefined ? {} : { eu: row.eu * times }), per: per ?? row.per, basis: 'vendor', source: row.source, readOn: book.readOn }
}
export const aw = from(aws as Book, 'AWS')
export const az = from(azure as Book, 'Azure')
export const gc = from(gcp as Book, 'Google Cloud')

/** A planning figure of ours rather than a vendor's price. Always shown as an assumption. */
export const guess = (us: number, per: string): Price => ({ us, per, basis: 'assumption' })
export const free: Price = { us: 0, per: 'use', basis: 'assumption' }

export interface ModelRow {
  name: string; vendor: string; tier: 'small' | 'medium' | 'large'
  in: number; cached: number; out: number
  regional?: { in: number; cached: number; out: number }; regionalEu?: { in: number; cached: number; out: number }
  tpm: number; tpmSteps?: number[]; source: string; limitBasis: 'vendor' | 'assumption'; limitSource?: string
  tuned?: boolean
  reserve?: { unit: string; tpm: number; out: number; cached: number; min: number; step: number; source: string }
}
export const modelRows = models.models as unknown as Record<string, ModelRow>
export const modelSource = (key?: string) => (key ? (models.sources as Record<string, string>)[key] : undefined)
export const modelsReadOn = models.readOn
export const priceBooks = [
  { vendor: 'AWS', readOn: aws.readOn, method: aws.method, count: Object.keys(aws.items).length },
  { vendor: 'Azure', readOn: azure.readOn, method: azure.method, count: Object.keys(azure.items).length },
  { vendor: 'Google Cloud', readOn: gcp.readOn, method: gcp.method, count: Object.keys(gcp.items).length },
  { vendor: 'Models', readOn: models.readOn, method: models.method, count: Object.keys(models.models).length },
]
