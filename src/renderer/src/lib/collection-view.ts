import type { CollectionSummary } from '@shared/collection'
import type { GalleryItem } from '@shared/gallery'
import type { DestinationId } from '@shared/generation'

export const itemCountLabel = (n: number): string =>
  n === 0 ? 'No items' : `${String(n)} ${n === 1 ? 'item' : 'items'}`

/** Why Save is disabled, or undefined when the form is fine. The brief problem comes from the brief checker. */
export function collectionProblem(form: {
  name: string
  destination: DestinationId | string | null
  designBriefProblem: string | undefined
}): string | undefined {
  const length = form.name.trim().length
  if (length === 0) return 'Give it a name.'
  if (length > 60) return 'Use 60 characters or fewer for the name.'
  if (!form.destination) return 'Choose a destination.'
  return form.designBriefProblem
}

/** The destination is fixed once the first item exists (ADR 0010). */
export const destinationLock = (
  itemCount: number,
): { isLocked: boolean; reason: string | undefined } =>
  itemCount > 0
    ? {
        isLocked: true,
        reason: 'The destination cannot change because the collection already has items.',
      }
    : { isLocked: false, reason: undefined }

export const collectionsFor = (
  collections: readonly CollectionSummary[],
  destination: DestinationId,
): CollectionSummary[] => collections.filter((c) => c.destination === destination)

/** The "Move to collection" choices: same destination only, never the one it is already in. */
export function moveChoices(
  collections: readonly CollectionSummary[],
  item: Pick<GalleryItem, 'destination' | 'collectionId'>,
): { collections: CollectionSummary[]; reason: string | undefined; canRemove: boolean } {
  const options = collectionsFor(collections, item.destination).filter(
    (c) => c.id !== item.collectionId,
  )
  return {
    collections: options,
    canRemove: item.collectionId !== undefined,
    reason: options.length
      ? undefined
      : 'No other collection has the same destination as this item. Create one first.',
  }
}

export const filterByCollection = (items: readonly GalleryItem[], filter: string): GalleryItem[] =>
  filter === 'all'
    ? [...items]
    : items.filter((i) => (filter === 'none' ? !i.collectionId : i.collectionId === filter))

/** One filter chip per collection that has items in the Gallery. */
export function collectionFilterOptions(
  items: readonly GalleryItem[],
): { id: string; name: string }[] {
  const seen = new Map<string, string>()
  for (const i of items)
    if (i.collectionId && i.collectionName) seen.set(i.collectionId, i.collectionName)
  return [...seen].map(([id, name]) => ({ id, name }))
}

export function deleteCollectionPrompt(
  name: string,
  itemCount: number,
): { title: string; body: string; keep: string; trash: string; hasItems: boolean } {
  const hasItems = itemCount > 0
  return {
    title: `Delete "${name}"?`,
    hasItems,
    body: hasItems
      ? `It has ${itemCount === 1 ? '1 item' : `${String(itemCount)} items`}. Choose what happens to them. You can undo right after deleting.`
      : 'It moves to the trash. You can undo right after deleting.',
    keep: 'Keep items as one-offs',
    trash: 'Move items to trash too',
  }
}
