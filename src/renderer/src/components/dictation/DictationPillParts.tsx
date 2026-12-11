// Adapted from Orca src/renderer/src/components/dictation/DictationIndicator.tsx (MIT, © 2026 Lovecast Inc.).
import type { CSSProperties } from 'react'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { dispatchDictationControl } from '../../lib/dictation/control-events'
import { DICTATION_SHORTCUT_LABEL } from '../../lib/dictation/shortcut'

const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
}

/** What a screen reader hears while the pill's own text is aria-hidden. */
export function DictationPillAnnouncer({ text }: { text: string }) {
  return (
    <span role="status" aria-live="polite" aria-atomic="true" style={visuallyHidden}>
      {text}
    </span>
  )
}

const muted: CSSProperties = { color: 'var(--color-text-secondary)' }

/** The pill's ✕: cancels a dictation, or discards a failed one's recording. */
export function DictationPillCloseButton({
  label,
  onClick = () => dispatchDictationControl('cancel'),
}: {
  label: string
  onClick?: () => void
}) {
  return (
    <IconButton
      label={label}
      tooltip={label}
      size="sm"
      variant="ghost"
      icon={<Icon icon="close" />}
      onClick={onClick}
    />
  )
}

export function DictationPillStatus({ label }: { label: string }) {
  return (
    <span
      aria-hidden
      style={{
        ...muted,
        flex: 1,
        minWidth: 0,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

export function DictationPillFinishButton({
  label,
  showShortcut = true,
}: {
  label: string
  /** Hold mode finishes on release, so the toggle shortcut does not apply. */
  showShortcut?: boolean
}) {
  return (
    <IconButton
      label={label}
      tooltip={showShortcut ? `${label} (${DICTATION_SHORTCUT_LABEL()})` : label}
      size="sm"
      variant="primary"
      icon={<Icon icon="check" />}
      onClick={() => dispatchDictationControl('stop')}
    />
  )
}
