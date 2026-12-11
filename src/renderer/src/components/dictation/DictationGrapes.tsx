// Adapted from Orca src/renderer/src/components/dictation/DictationGrapes.tsx (MIT, © 2026 Lovecast Inc.).
import { DICTATION_GRAPES } from '@shared/dictation/audio-meter'

type DictationGrapesProps = {
  level: number
  /** Moves with the voice; otherwise the grapes rest and pulse. */
  active: boolean
  isClipping?: boolean
}

export function DictationGrapes({ level, active, isClipping = false }: DictationGrapesProps) {
  const normalizedLevel = Math.min(1, Math.max(0, level))
  return (
    <div
      data-testid="dictation-grapes"
      aria-hidden="true"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        flexShrink: 0,
        width: '2.75rem',
        height: '1.5rem',
        overflow: 'hidden',
        color: isClipping ? 'var(--color-icon-error)' : 'var(--color-icon-primary)',
        animation: active ? undefined : 'dictation-pulse 2s ease-in-out infinite',
      }}
    >
      {DICTATION_GRAPES.map((grape, index) => {
        const energy = active ? normalizedLevel : 0
        const scale = grape.base + energy * grape.response
        const verticalOffset = energy * grape.lift * 2
        return (
          <span
            key={index}
            style={{
              flexShrink: 0,
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: 'currentColor',
              opacity: 0.8,
              transform: `translateY(${verticalOffset}px) scale(${scale})`,
              transition: 'transform 100ms ease-out',
            }}
          />
        )
      })}
    </div>
  )
}
