// Adapted from Orca src/renderer/src/components/dictation/DictationIndicator.tsx (MIT, © 2026 Lovecast Inc.).
import { isDictationPillShown } from '@shared/dictation/session-machine'
import type { DictationPillAnchor } from '../../lib/dictation/pill-anchor'
import type { SpeechModelUpdateTarget } from '../../lib/dictation/speech-model-update-target'
import type { DictationFailureKind } from '../../lib/dictation/start-error'
import { useDictationStore } from '../../lib/dictation/store'
import type { DictationCleanupNotice } from '../../lib/dictation/use-dictation-cleanup'
import { DictationCleanupNoticePill } from './DictationCleanupNoticePill'
import { DictationPill } from './DictationPill'
import { DictationSetupPill } from './DictationSetupPill'

export type DictationIndicatorProps = {
  /** The mic is recording (and buffering) while the speech engine is still starting. */
  captureLive: boolean
  anchor: DictationPillAnchor | null
  /** Set while the error pill shows a failed recording that can be retried. */
  failure: DictationFailureKind | null
  /** A send is waiting for this dictation's words to land. */
  queued: boolean
  cleanup: {
    /** AI cleanup is running on the finished dictation's words. */
    cleaning: boolean
    notice: DictationCleanupNotice | null
    dismissNotice: () => void
  }
}

type DictationSetupProps = {
  /** Set while the pill offers the download the selected model needs instead of recording. */
  setup: SpeechModelUpdateTarget | null
  onSetupClose: () => void
  onDeleteFailed: (label: string) => void
}

export function DictationIndicator({
  setup,
  onSetupClose,
  onDeleteFailed,
  ...props
}: DictationIndicatorProps & DictationSetupProps) {
  const dictationState = useDictationStore((s) => s.dictationState)
  if (isDictationPillShown(dictationState)) return <DictationPill {...props} />
  if (setup) {
    return (
      <DictationSetupPill
        target={setup}
        anchor={props.anchor}
        onClose={onSetupClose}
        onDeleteFailed={onDeleteFailed}
      />
    )
  }
  const { notice, dismissNotice } = props.cleanup
  return notice ? <DictationCleanupNoticePill notice={notice} onClose={dismissNotice} /> : null
}
