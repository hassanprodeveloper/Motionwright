import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { DestinationId, kindOf } from '@shared/generation'
import type { Generation } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { destinationSections } from '../lib/start-view'
import { PresetSummary } from './PresetSummary'

type Props = {
  isOpen: boolean
  onClose: () => void
  onCreate: (destination: DestinationId) => Promise<Generation>
  onCreated: (generation: Generation) => void
}

export function StartDialog({ isOpen, onClose, onCreate, onCreated }: Props) {
  const [destination, setDestination] = useState<DestinationId | null>(null)
  const [isBusy, setBusy] = useState(false)

  const start = async () => {
    if (!destination) return
    setBusy(true)
    try {
      const generation = await onCreate(destination)
      setDestination(null)
      onClose()
      onCreated(generation)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Stack gap={4}>
        <Heading level={2}>New generation</Heading>
        <Text type="supporting">
          Pick where it will be published. This cannot change later, so start a new one for a
          different destination.
        </Text>
        <Selector
          label="Destination"
          hasClear
          options={destinationSections()}
          value={destination}
          onChange={(value) => {
            const parsed = DestinationId.safeParse(value)
            setDestination(parsed.success ? parsed.data : null)
          }}
        />
        {destination && <Text type="supporting">Kind: {kindOf(destination)}</Text>}
        {destination && <PresetSummary preset={presetOf(destination)} />}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            label="Start"
            variant="primary"
            isDisabled={!destination}
            isLoading={isBusy}
            onClick={() => void start()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
