// Adapted from Orca src/renderer/src/components/dictation/DictationSetupPill.tsx (MIT, © 2026 Lovecast Inc.).
import { useEffect, useEffectEvent, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import type { DictationPillAnchor } from '../../lib/dictation/pill-anchor'
import type { SpeechModelUpdateTarget } from '../../lib/dictation/speech-model-update-target'
import { DICTATION_SHORTCUT_LABEL } from '../../lib/dictation/shortcut'
import { useSpeechModelUpdateDownload } from '../../lib/dictation/use-speech-model-update-download'
import { DictationPillAnnouncer, DictationPillCloseButton } from './DictationPillParts'
import { DictationPillShell } from './DictationPillShell'

const DONE_AUTO_HIDE_MS = 4000
const grow = {
  display: 'flex',
  flex: 1,
  minWidth: 0,
  alignItems: 'center',
  gap: 'var(--spacing-2)',
} as const

/** Esc closes the pill, except mid-download so it can still reach whatever is underneath. */
function useEscCloses(active: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!active) return
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (
        event.key !== 'Escape' ||
        event.isComposing ||
        event.shiftKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return
      event.preventDefault()
      event.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [active, onClose])
}

/** Shown instead of recording when the selected model needs a download: it downloads in place. */
export function DictationSetupPill({
  target,
  anchor,
  onClose,
  onDeleteFailed,
}: {
  target: SpeechModelUpdateTarget
  anchor: DictationPillAnchor | null
  onClose: () => void
  onDeleteFailed: (label: string) => void
}) {
  const download = useSpeechModelUpdateDownload(target, onClose, onDeleteFailed)
  const { phase, percent } = download
  const retired = Boolean(target.retired)

  useEscCloses(phase !== 'downloading', onClose)
  // Spec 060 AC-4: a selected model that isn't on disk downloads in place, without a second tap.
  const autoStart = phase === 'notice'
  const startDownload = useEffectEvent(() => download.start())
  useEffect(() => {
    if (autoStart) startDownload()
  }, [autoStart])
  useEffect(() => {
    if (phase !== 'done' || retired) return
    const timer = window.setTimeout(onClose, DONE_AUTO_HIDE_MS)
    return () => window.clearTimeout(timer)
  }, [phase, retired, onClose])

  let icon: ReactNode
  let message: ReactNode
  let announced: string
  let actions: ReactNode = null
  let closeLabel = 'Dismiss'
  let close = onClose

  if (phase === 'failed') {
    announced = 'Download stopped. Check your connection.'
    icon = <Icon icon="error" color="error" />
    message = <span style={grow}>{announced}</span>
    actions = <Button label="Try again" size="sm" variant="primary" onClick={download.start} />
  } else if (phase === 'done') {
    announced = 'Dictation is ready.'
    icon = <Icon icon="check" color="success" />
    message = (
      <span style={grow}>
        {announced} Press {DICTATION_SHORTCUT_LABEL()}
      </span>
    )
    actions = retired ? (
      <Button
        label="Delete old model"
        size="sm"
        variant="ghost"
        isDisabled={download.deleting}
        onClick={download.deleteRetired}
      />
    ) : null
  } else {
    announced = 'Setting up dictation'
    icon = <Icon icon="arrowDown" color="secondary" />
    closeLabel = 'Cancel download'
    close = () => {
      download.cancel()
      onClose()
    }
    message = (
      <span style={grow} title={`${download.doneMb} of ${download.totalMb} MB`}>
        <span style={{ whiteSpace: 'nowrap' }}>{announced}</span>
        <span style={{ flex: 1, minWidth: '3rem' }}>
          <ProgressBar label="Download progress" isLabelHidden value={percent} />
        </span>
        <span
          style={{
            width: '2.25rem',
            textAlign: 'right',
            fontSize: '0.75rem',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {percent}%
        </span>
      </span>
    )
  }

  return (
    <DictationPillShell
      anchor={anchor}
      testId="dictation-setup-pill"
      borderColor={phase === 'failed' ? 'var(--color-border-error)' : undefined}
    >
      <DictationPillAnnouncer text={announced} />
      {icon}
      {message}
      {actions}
      <DictationPillCloseButton label={closeLabel} onClick={close} />
    </DictationPillShell>
  )
}
