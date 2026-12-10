import { COLLECTION_NAME_MAX, MAX_COLLECTIONS } from '@shared/assets/collections'
import type { CollectionSummary } from '@shared/assets/collections'

/** Why a collection name is not allowed: empty, over 60 characters, or already used (case-insensitive). */
export const nameProblem = (
  name: string,
  existing: readonly CollectionSummary[],
  selfId?: string,
): string | undefined => {
  const trimmed = name.trim()
  if (!trimmed) return 'The name is empty.'
  if (trimmed.length > COLLECTION_NAME_MAX)
    return `Use ${String(COLLECTION_NAME_MAX)} characters or fewer.`
  const taken = existing.some(
    (c) => c.id !== selfId && c.name.toLowerCase() === trimmed.toLowerCase(),
  )
  return taken ? `A collection named "${trimmed}" already exists.` : undefined
}

/** "No items", "1 item", "12 items". */
export const itemCountLabel = (count: number): string =>
  count === 0 ? 'No items' : count === 1 ? '1 item' : `${String(count)} items`

const outputs = (n: number): string => (n === 1 ? 'the output' : `the ${String(n)} outputs`)

/**
 * The delete dialog: title, and the two choices with their consequences ("Keep the 3 outputs" /
 * "Move the 3 outputs to the trash too"). With no items there is one plain confirm (`choices` empty).
 */
export const deleteCollectionPrompt = (
  c: CollectionSummary,
): { title: string; choices: { value: 'keep' | 'trash'; label: string }[] } => ({
  title: `Delete "${c.name}"?`,
  choices:
    c.itemCount === 0
      ? []
      : [
          { value: 'keep', label: `Keep ${outputs(c.itemCount)}` },
          { value: 'trash', label: `Move ${outputs(c.itemCount)} to the trash too` },
        ],
})

/** True when the 50 collection limit is reached (the "New collection" button is disabled with a tooltip). */
export const atLimit = (list: readonly CollectionSummary[]): boolean =>
  list.length >= MAX_COLLECTIONS
