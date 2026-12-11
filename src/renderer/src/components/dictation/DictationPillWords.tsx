// Adapted from Orca src/renderer/src/components/dictation/DictationIndicator.tsx (MIT, © 2026 Lovecast Inc.).
import type { CSSProperties } from 'react'
import { dictationSeparators } from '@shared/dictation/transcript-spacing'

const muted: CSSProperties = { color: 'var(--color-text-secondary)' }

function formatElapsed(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function DictationPillElapsed({
  seconds,
  warning = false,
}: {
  seconds: number
  warning?: boolean
}) {
  return (
    <span
      aria-hidden
      style={{
        width: '2.25rem',
        flexShrink: 0,
        textAlign: 'right',
        fontSize: '0.75rem',
        fontVariantNumeric: 'tabular-nums',
        color: warning ? 'var(--color-text-warning)' : 'var(--color-text-secondary)',
      }}
    >
      {formatElapsed(seconds)}
    </span>
  )
}

// Words heard but not committed yet: they land at the next pause.
function DictationPendingDots() {
  return (
    <span style={{ marginLeft: 6, display: 'inline-flex', gap: 4, verticalAlign: 'middle' }}>
      {[0, 150, 300].map((delayMs) => (
        <span
          key={delayMs}
          style={{
            width: 4,
            height: 4,
            borderRadius: '50%',
            background: 'var(--color-icon-secondary)',
            animation: `dictation-pulse 1s ease-in-out ${delayMs}ms infinite`,
          }}
        />
      ))}
    </span>
  )
}

/** Words heard so far, right-aligned so the newest stay in view; older ones fade off the left edge. */
export function DictationPillWords({
  committed,
  tentative,
  speechPending,
}: {
  committed: string
  tentative: string
  speechPending: boolean
}) {
  return (
    <span
      aria-hidden
      style={{
        display: 'flex',
        flex: 1,
        minWidth: 0,
        height: '1.5rem',
        alignItems: 'center',
        justifyContent: 'flex-end',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        maskImage: 'linear-gradient(to right, transparent, black 24px)',
      }}
    >
      <span style={{ flexShrink: 0 }}>
        {committed}
        {dictationSeparators(committed, tentative, '').leading}
        <span style={muted}>{tentative}</span>
        {speechPending ? <DictationPendingDots /> : null}
      </span>
    </span>
  )
}
