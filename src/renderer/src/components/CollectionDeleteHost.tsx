import { Button } from '@astryxdesign/core/Button'
import { useToast } from '@astryxdesign/core/Toast'
import type { CollectionsApi } from '../lib/use-collections'
import { CollectionDeleteDialog } from './CollectionDeleteDialog'

type Props = {
  id: string
  name: string
  itemCount: number
  api: CollectionsApi
  onCancel: () => void
  onDeleted: () => void
}

/** Deletes with the chosen item handling, then shows one Undo that restores the collection and its items. */
export function CollectionDeleteHost({ id, name, itemCount, api, onCancel, onDeleted }: Props) {
  const toast = useToast()
  const undo = (trash: Parameters<CollectionsApi['restore']>[0]) =>
    void api
      .restore(trash)
      .catch((e: unknown) =>
        toast({ body: e instanceof Error ? e.message : 'Could not undo.', type: 'error' }),
      )
  return (
    <CollectionDeleteDialog
      name={name}
      itemCount={itemCount}
      onCancel={onCancel}
      onConfirm={async (choice) => {
        const trash = await api.remove(id, choice)
        onDeleted()
        toast({
          body: `Deleted "${name}".`,
          isAutoHide: true,
          autoHideDuration: 10_000,
          endContent: <Button label="Undo" size="sm" onClick={() => undo(trash)} />,
        })
      }}
    />
  )
}
