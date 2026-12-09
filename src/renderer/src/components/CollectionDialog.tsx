import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { BrandKit } from '@shared/brand'
import type { CollectionInput, CollectionSummary } from '@shared/collection'
import { BRIEF_MAX } from '@shared/design-brief'
import { DestinationId } from '@shared/generation'
import { briefStatus } from '../lib/brief-view'
import { collectionProblem, destinationLock } from '../lib/collection-view'
import { destinationSections } from '../lib/start-view'
import { useBriefCheck } from '../lib/use-brief-check'

type Props = {
  /** The collection being edited; absent when creating. */
  initial?: CollectionSummary
  kits: readonly BrandKit[]
  onClose: () => void
  onSave: (input: CollectionInput) => Promise<void>
}

/** Create or edit a collection. The destination is fixed once it has items; kit and brief affect new items only. */
export function CollectionDialog({ initial, kits, onClose, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [destination, setDestination] = useState<DestinationId | null>(initial?.destination ?? null)
  const [kitId, setKitId] = useState<string | null>(initial?.brandKitId ?? null)
  const [brief, setBrief] = useState(initial?.designBrief ?? '')
  const [error, setError] = useState('')
  const [isBusy, setBusy] = useState(false)
  const check = useBriefCheck(brief)
  const lock = destinationLock(initial?.itemCount ?? 0)
  const isBriefSet = brief.trim() !== ''
  const briefProblem = !isBriefSet
    ? undefined
    : check === undefined
      ? 'Checking the brief.'
      : check.ok
        ? undefined
        : check.errors.join('; ')
  const problem = collectionProblem({ name, destination, designBriefProblem: briefProblem })

  const save = async () => {
    if (!destination) return
    setBusy(true)
    try {
      await onSave({
        name: name.trim(),
        destination,
        brandKitId: kitId,
        designBrief: isBriefSet ? brief : null,
      })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the collection.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()}>
      <Stack gap={4}>
        <Heading level={2}>{initial ? 'Edit collection' : 'New collection'}</Heading>
        <TextInput label="Name" value={name} onChange={setName} />
        <Selector
          label="Destination"
          description="Every item in the collection uses this destination."
          disabledMessage={lock.reason}
          options={destinationSections()}
          value={destination ?? undefined}
          isDisabled={lock.isLocked}
          onChange={(v) => {
            const parsed = DestinationId.safeParse(v)
            if (parsed.success) setDestination(parsed.data)
          }}
        />
        <Selector
          label="Brand kit"
          isOptional
          hasClear
          options={kits.map((k) => ({ value: k.id, label: k.name }))}
          value={kitId}
          onChange={(v) => setKitId(v ?? null)}
        />
        <TextArea
          label="Design brief"
          description="Optional. Paste a brief copied from a generation."
          isOptional
          value={brief}
          onChange={setBrief}
          rows={5}
          maxLength={BRIEF_MAX}
          status={briefStatus(brief, check)}
        />
        <Text type="supporting">
          Changing the brand kit or the brief affects new items only. Items already made keep their
          own copy.
        </Text>
        {error && <Text type="supporting">{error}</Text>}
        {problem && <Text type="supporting">{problem}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            label="Save"
            variant="primary"
            isDisabled={problem !== undefined}
            isLoading={isBusy}
            onClick={() => void save()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
