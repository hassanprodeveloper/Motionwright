// Adapted from Orca src/renderer/src/components/dictation/DictationIndicator.tsx (MIT, © 2026 Lovecast Inc.).
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { MAX_CLOUD_TRANSCRIPTION_SECONDS } from '@shared/dictation/finish-deadlines'
import { useDictationMeter } from '../../lib/dictation/meter-store'
import { useDictationSettings } from '../../lib/dictation/settings-store'
import { useDictationStore } from '../../lib/dictation/store'
import {
  useDelayedFlag,
  useElapsedSeconds,
  useIsCloudModel,
} from '../../lib/dictation/use-pill-clock'
import { DictationGrapes } from './DictationGrapes'
import { DictationPillFailure } from './DictationPillFailure'
import {
  DictationPillAnnouncer,
  DictationPillCloseButton,
  DictationPillFinishButton,
  DictationPillStatus,
} from './DictationPillParts'
import { DictationPillElapsed, DictationPillWords } from './DictationPillWords'
import { DictationPillShell } from './DictationPillShell'
import type { DictationIndicatorProps } from './DictationIndicator'

// The finish button turns into a spinner only when finishing is slow enough to notice.
const FINISH_SPINNER_DELAY_MS = 200
// The timer warns a minute before cloud dictation stops.
const CLOUD_LIMIT_WARNING_SECONDS = MAX_CLOUD_TRANSCRIPTION_SECONDS - 60

// Only this re-renders per meter tick, not the whole pill.
function DictationPillMeter({ recording, status }: { recording: boolean; status: string }) {
  const meter = useDictationMeter()
  const clipping = recording && meter.isClipping
  return (
    <>
      <DictationPillAnnouncer text={clipping ? 'Too loud' : status} />
      <DictationGrapes level={meter.level} active={recording} isClipping={clipping} />
    </>
  )
}

export function DictationPill({
  captureLive,
  anchor,
  failure,
  queued,
  cleanup,
}: DictationIndicatorProps) {
  const dictationState = useDictationStore((s) => s.dictationState)
  const liveText = useDictationStore((s) => s.liveText)
  const isHoldMode = useDictationSettings().dictationMode === 'hold'
  const cloudModel = useIsCloudModel()

  const finishing = dictationState === 'stopping'
  const recording = dictationState === 'listening' || (dictationState === 'starting' && captureLive)
  // Counts recorded time, so it waits for the mic to open.
  const seconds = useElapsedSeconds(recording)
  const showSpinner = useDelayedFlag(finishing, FINISH_SPINNER_DELAY_MS)
  const nearCloudLimit = cloudModel && seconds >= CLOUD_LIMIT_WARNING_SECONDS
  const failedKind = dictationState === 'error' ? failure : null
  const { committed, speechPending } = liveText
  const tentative = liveText.tentative.trim()
  const { cleaning } = cleanup
  // While cleaning up, the pill says so; the queued send shows again once the text lands.
  const queuedStatus = !cleaning && queued ? 'Sends when the text lands' : null
  const status = cleaning ? 'Cleaning up…' : finishing ? 'Finishing…' : 'Listening…'
  const announced = nearCloudLimit ? `${status} One minute left.` : (queuedStatus ?? status)

  return (
    <DictationPillShell
      anchor={anchor}
      testId="dictation-indicator"
      borderColor={failedKind ? 'var(--color-border-error)' : undefined}
    >
      {failedKind ? (
        <DictationPillFailure kind={failedKind} />
      ) : (
        <>
          <DictationPillCloseButton label={cleaning ? 'Skip cleanup' : 'Cancel'} />
          <DictationPillMeter recording={recording} status={announced} />
          {queuedStatus ? (
            <span
              aria-hidden
              style={{
                display: 'flex',
                flex: 1,
                minWidth: 0,
                alignItems: 'center',
                gap: 6,
                color: 'var(--color-text-secondary)',
              }}
            >
              <Icon icon="arrowUp" size="sm" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {queuedStatus}
              </span>
            </span>
          ) : !cleaning && (committed || tentative || speechPending) ? (
            <DictationPillWords
              committed={committed}
              tentative={tentative}
              speechPending={speechPending}
            />
          ) : (
            <DictationPillStatus label={status} />
          )}
          <DictationPillElapsed seconds={seconds} warning={nearCloudLimit} />
          {finishing ? (
            <span
              aria-hidden
              style={{
                display: 'grid',
                placeItems: 'center',
                width: '1.5rem',
                height: '1.5rem',
                flexShrink: 0,
              }}
            >
              {showSpinner ? (
                <Spinner size="sm" aria-label="Finishing" />
              ) : (
                <Icon icon="check" size="sm" />
              )}
            </span>
          ) : (
            <DictationPillFinishButton label="Finish" showShortcut={!isHoldMode} />
          )}
        </>
      )}
    </DictationPillShell>
  )
}
