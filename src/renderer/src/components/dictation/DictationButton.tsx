// Adapted from Orca src/renderer/src/components/native-chat/composer/controls/NativeChatDictationButton.tsx (MIT, © 2026 Lovecast Inc.).
import { useCallback, useState } from 'react'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { dispatchDictationControl } from '../../lib/dictation/control-events'
import { useDictationSettings } from '../../lib/dictation/settings-store'
import { useDictationStore } from '../../lib/dictation/store'

/**
 * The composer's mic: a tap toggles dictation, or in hold mode it records while pressed. While voice is
 * off or has no model it still taps, so the press shows how to set it up (spec 060 AC-2, AC-3).
 */
export function DictationButton({ isDisabled = false }: { isDisabled?: boolean }) {
  const phase = useDictationStore((s) => s.dictationState)
  const isHoldMode = useDictationSettings().dictationMode === 'hold'
  const [pressed, setPressed] = useState(false)
  const isDictating =
    pressed || phase === 'starting' || phase === 'listening' || phase === 'stopping'
  const holds = isHoldMode && !isDisabled
  const label = isDictating ? 'Stop dictation' : 'Start dictation'

  const toggle = useCallback(() => {
    if (isDictating) dispatchDictationControl('stop')
    else if (!isDisabled) dispatchDictationControl('toggle')
  }, [isDictating, isDisabled])
  const holdStart = useCallback(() => {
    if (isDictating) return
    setPressed(true)
    dispatchDictationControl('start')
  }, [isDictating])
  const holdEnd = useCallback(() => {
    setPressed(false)
    dispatchDictationControl('stop')
  }, [])

  return (
    <span
      // Hold mode listens to the raw pointer, as Orca's button does.
      onPointerDown={(event) => {
        if (!holds) return
        event.preventDefault()
        holdStart()
      }}
      onPointerUp={() => holds && pressed && holdEnd()}
      onPointerCancel={() => holds && pressed && holdEnd()}
      onPointerLeave={(event) => holds && pressed && event.buttons === 1 && holdEnd()}
      style={{ display: 'inline-flex', touchAction: 'none' }}
    >
      <IconButton
        label={label}
        tooltip={label}
        size="sm"
        variant={isDictating ? 'secondary' : 'ghost'}
        isDisabled={isDisabled}
        icon={<Icon icon={isDictating ? 'stop' : 'microphone'} />}
        onClick={holds ? undefined : toggle}
      />
    </span>
  )
}
