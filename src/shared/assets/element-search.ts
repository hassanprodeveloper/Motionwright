import type { Element, ElementKind } from '../elements'
import { pending } from './pending'

export type SearchOptions = {
  /** Only these kinds; all kinds when absent or empty. */
  kinds?: readonly ElementKind[]
  /** Most results; `MENTION_RESULTS` when absent. */
  limit?: number
}

/**
 * Ranks elements for the @-mention picker and `elements:search` (spec 053). Pure, so main and renderer
 * rank the same way. Case-insensitive; ranks: exact name, name prefix, word prefix inside the name,
 * substring, then a tag match. Ties: newest `createdAt` first. An empty query returns the newest.
 */
export const searchElements = <E extends Element>(
  elements: readonly E[],
  query: string,
  options: SearchOptions = {},
): E[] => pending('searchElements', elements, query, options)
