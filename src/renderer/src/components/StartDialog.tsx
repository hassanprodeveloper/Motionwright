import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { BRIEF_MAX } from '@shared/design-brief'
import { DestinationId, kindOf } from '@shared/generation'
import type { Generation } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { briefStatus } from '../lib/brief-view'
import { destinationSections } from '../lib/start-view'
import { useBriefCheck } from '../lib/use-brief-check'
import { PresetSummary } from './PresetSummary'

type Props = {
  isOpen: boolean
  onClose: () => void
  onCreate: (destination: DestinationId, designBrief?: string) => Promise<Generation>
  onCreated: (generation: Generation) => void
}

export function StartDialog({ isOpen, onClose, onCreate, onCreated }: Props) {
  const [destination, setDestination] = useState<DestinationId | null>(null)
  const [isBusy, setBusy] = useState(false)
  const [brief, setBrief] = useState('')
  const check = useBriefCheck(brief)
  const status = briefStatus(brief, check)
  const isBriefBad = brief.trim() !== '' && check?.ok !== true

  const start = async () => {
    if (!destination) return
    setBusy(true)
    try {
      const generation = await onCreate(destination, brief.trim() || undefined)
      setDestination(null)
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
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            label="Start"
            variant="primary"
            isDisabled={!destination || isBriefBad}
            isLoading={isBusy}
            onClick={() => void start()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}
