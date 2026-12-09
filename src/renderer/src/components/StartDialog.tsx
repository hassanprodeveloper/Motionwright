import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { CollectionSummary } from '@shared/collection'
import { BRIEF_MAX } from '@shared/design-brief'
import { DestinationId, kindOf } from '@shared/generation'
import type { Kind } from '@shared/generation'
import type { Generation } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { briefStatus } from '../lib/brief-view'
import { collectionsFor } from '../lib/collection-view'
import { destinationSections } from '../lib/start-view'
import { useBriefCheck } from '../lib/use-brief-check'
import { PresetSummary } from './PresetSummary'

type Props = {
  isOpen: boolean
  onClose: () => void
  onCreate: (
    destination: DestinationId,
    designBrief?: string,
    collectionId?: string,
  ) => Promise<Generation>
  /** Start inside this collection: destination fixed, kit and brief come from it (spec 015). */
  collection?: CollectionSummary
  /** Collections the user may add the new item to (those with the chosen destination are listed). */
  collections?: readonly CollectionSummary[]
  onCreated: (generation: Generation) => void
  /** Show only this group's destinations (the Home tiles). */
  kind?: Kind
}

export function StartDialog({
  isOpen,
  onClose,
  onCreate,
  onCreated,
  collection,
  collections = [],
  kind,
}: Props) {
  const [picked, setDestination] = useState<DestinationId | null>(null)
  const [collectionId, setCollectionId] = useState<string | null>(null)
  const destination = collection?.destination ?? picked
  const matching = destination ? collectionsFor(collections, destination) : []
  const [isBusy, setBusy] = useState(false)
  const [brief, setBrief] = useState('')
  const check = useBriefCheck(brief)
  const status = briefStatus(brief, check)
  const isBriefBad = brief.trim() !== '' && check?.ok !== true

  const start = async () => {
    if (!destination) return
    setBusy(true)
    try {
      const generation = await onCreate(
        destination,
        collection ? undefined : brief.trim() || undefined,
        collection?.id ?? collectionId ?? undefined,
      )
      setDestination(null)
      setCollectionId(null)
      setBrief('')
      onClose()
      onCreated(generation)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Stack gap={4}>
        <Heading level={2}>{collection ? `New in ${collection.name}` : 'New generation'}</Heading>
        {collection ? (
          <Text type="supporting">
            The destination is fixed by the collection ({collection.destinationLabel}).
            {collection.brandKitName
              ? ` The brand kit ${collection.brandKitName} is preselected; you can change it in the chat.`
              : ''}
            {collection.designBrief ? ' Its design brief is applied.' : ''}
          </Text>
        ) : (
          <>
            <Text type="supporting">
              Pick where it will be published. This cannot change later, so start a new one for a
              different destination.
            </Text>
            <Selector
              label="Destination"
              hasClear
              options={destinationSections(kind)}
              value={destination}
              onChange={(value) => {
                const parsed = DestinationId.safeParse(value)
                setDestination(parsed.success ? parsed.data : null)
                setCollectionId(null)
              }}
            />
          </>
        )}
        {destination && <Text type="supporting">Kind: {kindOf(destination)}</Text>}
        {destination && <PresetSummary preset={presetOf(destination)} />}
        {!collection && matching.length > 0 && (
          <Selector
            label="Add to a collection"
            isOptional
            hasClear
            options={matching.map((c) => ({ value: c.id, label: c.name }))}
            value={collectionId}
            onChange={setCollectionId}
          />
        )}
        {!collection && !collectionId && (
          <TextArea
            label="Start from a design brief"
            description="Optional. Paste a brief copied from another generation to reuse its look. The kind and destination above stay as you chose."
            isOptional
            value={brief}
            onChange={setBrief}
            rows={4}
            maxLength={BRIEF_MAX}
            status={status}
          />
        )}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            label="Start"
            variant="primary"
            isDisabled={!destination || (!collection && !collectionId && isBriefBad)}
            isLoading={isBusy}
            onClick={() => void start()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
