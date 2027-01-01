import { useSyncExternalStore } from 'react'

/** Addresses look like #lab--bank-dispute--cost: letters, digits and hyphens only, so they survive being shared. */
export interface Route { page: string; id: string; tab: string }
const parse = (): Route => { const [page = '', id = '', tab = ''] = decodeURIComponent(location.hash.replace(/^#/, '')).split('--'); return { page: page || 'home', id, tab } }
let now = parse()
const listeners = new Set<() => void>()
addEventListener('hashchange', () => { const before = now; now = parse(); for (const l of listeners) l(); if (before.page !== now.page || before.id !== now.id) scrollTo({ top: 0, behavior: 'instant' }) })
export const href = (page: string, id = '', tab = '') => `#${[page, id, tab].filter(Boolean).join('--')}`
export const go = (page: string, id = '', tab = '') => { location.hash = href(page, id, tab) }
/** Changes the address without adding a step to the Back button. */
export const swap = (page: string, id = '', tab = '') => { history.replaceState(null, '', href(page, id, tab)); now = parse(); for (const l of listeners) l() }
export const useRoute = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => now)
