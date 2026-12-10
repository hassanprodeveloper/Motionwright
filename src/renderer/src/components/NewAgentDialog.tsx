import { DESTINATIONS } from '@shared/generation'
import { useCollections } from '../lib/use-collections'
import { useGenerations } from '../lib/use-generations'
import { StartDialog } from './StartDialog'

type Props = { isOpen: boolean; onClose: () => void; onOpen: (id: string) => void }

/** "New with Agent": pick everything about the new item, then land in its agent chat. */
export function NewAgentDialog({ isOpen, onClose, onOpen }: Props) {
  const { create } = useGenerations()
  const { collections } = useCollections()
  return (
    <StartDialog
      isOpen={isOpen}
      onClose={onClose}
      collections={collections}
      onCreate={(destination, designBrief, collectionId) =>
        create(
          DESTINATIONS.find((d) => d.id === destination)!.kind,
          destination,
          undefined,
          designBrief,
          collectionId,
        )
      }
      onCreated={(g) => onOpen(g.id)}
    />
  )
}
