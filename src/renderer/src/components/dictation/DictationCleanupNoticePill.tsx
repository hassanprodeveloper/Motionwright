// Adapted from Orca src/renderer/src/components/dictation/DictationCleanupNoticePill.tsx (MIT, © 2026 Lovecast Inc.).
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import type { DictationCleanupNotice } from '../../lib/dictation/use-dictation-cleanup'
import { openVoiceSettings } from '../../lib/dictation/toasts'
import { DictationPillAnnouncer, DictationPillCloseButton } from './DictationPillParts'
import { DictationPillShell } from './DictationPillShell'

/** After the words landed as heard because cleanup failed or took too long; closes itself. */
export function DictationCleanupNoticePill({
  notice,
  onClose,
}: {
  notice: DictationCleanupNotice
  onClose: () => void
}) {
  const message =
    notice.kind === 'timed-out'
      ? 'Cleanup took too long. Inserted as heard.'
      : 'Cleanup failed. Inserted as heard.'
  return (
    <DictationPillShell
      anchor={notice.anchor}
      testId="dictation-cleanup-notice"
      borderColor="var(--color-border-warning)"
    >
      <DictationPillAnnouncer text={message} />
      <DictationPillCloseButton label="Dismiss" onClick={onClose} />
      <Icon icon="warning" color="warning" />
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
      {notice.kind === 'failed' ? (
        <Button
          label="Open settings"
          size="sm"
          variant="ghost"
          onClick={() => {
            onClose()
            openVoiceSettings()
          }}
        />
      ) : null}
    </DictationPillShell>
  )
}
