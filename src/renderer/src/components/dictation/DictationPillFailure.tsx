// Adapted from Orca src/renderer/src/components/dictation/DictationPillFailure.tsx (MIT, © 2026 Lovecast Inc.).
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { dispatchDictationControl } from '../../lib/dictation/control-events'
import type { DictationFailureKind } from '../../lib/dictation/start-error'
import { openVoiceSettings } from '../../lib/dictation/toasts'
import { DictationPillAnnouncer, DictationPillCloseButton } from './DictationPillParts'

/** The error pill's row: it keeps the failed recording until Retry, ✕ or the next dictation. */
export function DictationPillFailure({ kind }: { kind: DictationFailureKind }) {
  const message =
    kind === 'settings' ? "Speech model couldn't load." : "Couldn't transcribe. Recording kept."
  return (
    <>
      <DictationPillAnnouncer text={message} />
      <DictationPillCloseButton label="Discard recording" />
      <Icon icon="error" color="error" />
      <span
        aria-hidden
        style={{
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {message}
      </span>
      {kind === 'settings' ? (
        <Button label="Open settings" size="sm" variant="ghost" onClick={openVoiceSettings} />
      ) : null}
      <Button
        label="Retry"
        size="sm"
        variant="primary"
        onClick={() => dispatchDictationControl('retry')}
      />
    </>
  )
}
