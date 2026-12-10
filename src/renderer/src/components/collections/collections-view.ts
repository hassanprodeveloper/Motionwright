import type { CollectionSummary } from '@shared/assets/collections'
import { pending } from '@shared/assets/pending'

/** Why a collection name is not allowed: empty, over 60 characters, or already used (case-insensitive). */
export const nameProblem = (
  name: string,
  existing: readonly CollectionSummary[],
  selfId?: string,
): string | undefined => pending('nameProblem', name, existing, selfId)

/** "No items", "1 item", "12 items". */
export const itemCountLabel = (count: number): string => pending('itemCountLabel', count)

/**
 * The delete dialog: title, and the two choices with their consequences ("Keep the 3 outputs" /
 * "Move the 3 outputs to the trash too"). With no items there is one plain confirm (`choices` empty).
 */
export const deleteCollectionPrompt = (
  c: CollectionSummary,
): { title: string; choices: { value: 'keep' | 'trash'; label: string }[] } =>
  pending('deleteCollectionPrompt', c)

/** True when the 50 collection limit is reached (the "New collection" button is disabled with a tooltip). */
export const atLimit = (list: readonly CollectionSummary[]): boolean => pending('atLimit', list)
