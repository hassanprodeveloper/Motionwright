import type { Element, ElementKind } from '../elements'
import { MENTION_RESULTS } from './library'

export type SearchOptions = {
  /** Only these kinds; all kinds when absent or empty. */
  kinds?: readonly ElementKind[]
  /** Most results; `MENTION_RESULTS` when absent. */
  limit?: number
}

/** 0 = exact … 4 = tag; undefined = no match. */
function rankOf(element: Element, q: string): number | undefined {
  const name = element.name.toLowerCase()
  if (name === q) return 0
  if (name.startsWith(q)) return 1
  if (name.split(/\s+/).some((word) => word.startsWith(q))) return 2
  if (name.includes(q)) return 3
  if (element.tags.some((t) => t.toLowerCase().includes(q))) return 4
  return undefined
}

const newest = (a: Element, b: Element): number => b.createdAt.localeCompare(a.createdAt)

/**
 * Ranks elements for the @-mention picker and `elements:search` (spec 053). Pure, so main and renderer
 * rank the same way. Case-insensitive; ranks: exact name, name prefix, word prefix inside the name,
 * substring, then a tag match. Ties: the shorter (closer) name, then newest `createdAt` first. An empty
 * query returns the newest.
 */
export const searchElements = <E extends Element>(
  elements: readonly E[],
  query: string,
  options: SearchOptions = {},
): E[] => {
  const limit = options.limit ?? MENTION_RESULTS
  const kinds = options.kinds?.length ? new Set(options.kinds) : undefined
  const pool = kinds ? elements.filter((e) => kinds.has(e.kind)) : [...elements]
  const q = query.trim().toLowerCase()
  if (!q) return pool.sort(newest).slice(0, limit)
  return pool
    .map((e) => ({ e, rank: rankOf(e, q) }))
    .filter((r): r is { e: E; rank: number } => r.rank !== undefined)
    .sort((a, b) => a.rank - b.rank || a.e.name.length - b.e.name.length || newest(a.e, b.e))
    .slice(0, limit)
    .map((r) => r.e)
}
