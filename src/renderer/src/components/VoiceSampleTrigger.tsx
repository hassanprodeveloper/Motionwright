import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Tooltip } from '@astryxdesign/core/Tooltip'
import { VOICE_SLOW_NOTICE } from '@shared/voice-notices'
import type { pickerAvailability } from '../lib/voices-view'

type Props = {
  availability: ReturnType<typeof pickerAvailability>
  /** The sample chosen now, as words, if any. */
  selectedLabel?: string | undefined
  /** The voice that was chosen is gone (an old preset): say so and offer a replacement. */
  isUnavailable?: boolean | undefined
  onOpen: () => void
  onOpenSetup: () => void
}

/** The button that opens the sample list; disabled with the reason and a Setup link until the pack is installed. */
export function VoiceSampleTrigger({
  availability,
  selectedLabel,
  isUnavailable,
  onOpen,
  onOpenSetup,
}: Props) {
  const { canChoose } = availability
  return (
    <Stack gap={2}>
      <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
        <Tooltip content={canChoose ? '' : availability.reason} isEnabled={!canChoose}>
          <span>
            <Button
              label={isUnavailable ? 'Choose a replacement voice' : 'Choose a sample voice'}
              variant="secondary"
              size="sm"
              isDisabled={!canChoose}
              onClick={onOpen}
            />
          </span>
        </Tooltip>
        {!availability.canChoose && (
          <Button label="Open Setup" variant="ghost" size="sm" onClick={onOpenSetup} />
        )}
      </Stack>
      {!availability.canChoose && (
        <Text type="supporting" size="sm">
          {availability.reason}
        </Text>
      )}
      <Text type="supporting" size="sm">
        {VOICE_SLOW_NOTICE}
      </Text>
      {isUnavailable && !selectedLabel && (
        <Text type="supporting" size="sm">
          Voice no longer available
        </Text>
      )}
      {selectedLabel && (
        <Text type="supporting" size="sm">
          {selectedLabel}
        </Text>
      )}
    </Stack>
  )
}
