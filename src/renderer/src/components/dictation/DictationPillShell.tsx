// Adapted from Orca src/renderer/src/components/dictation/DictationPillShell.tsx (MIT, © 2026 Lovecast Inc.).
import type { CSSProperties, ReactNode } from 'react'
import { useDictationPillBox, type DictationPillAnchor } from '../../lib/dictation/pill-anchor'

const PULSE_KEYFRAMES =
  '@keyframes dictation-pulse{50%{opacity:.5}}@media (prefers-reduced-motion:reduce){[data-testid=dictation-grapes]{animation:none!important}}'

const base: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
  height: '2.5rem',
  padding: '0 var(--spacing-2)',
  borderRadius: 'var(--radius-full)',
  border: '1px solid var(--color-border)',
  background: 'var(--color-background-popover)',
  color: 'var(--color-text-primary)',
  boxShadow: 'var(--shadow-high)',
  position: 'fixed',
  zIndex: 50,
  transform: 'translateX(-50%)',
}

/** The pill's floating container: just above its composer, or at the window's bottom centre without one. */
export function DictationPillShell({
  anchor,
  testId,
  borderColor,
  children,
}: {
  anchor: DictationPillAnchor | null
  testId: string
  /** Replaces the border colour, for error and warning pills. */
  borderColor?: string
  children: ReactNode
}) {
  const box = useDictationPillBox(anchor)
  const placement: CSSProperties = box
    ? { left: box.left, bottom: box.bottom, width: box.width }
    : { left: '50%', bottom: '3rem', width: 'min(440px, calc(100vw - 2rem))' }
  return (
    <div
      data-testid={testId}
      style={{ ...base, ...placement, ...(borderColor ? { borderColor } : null) }}
      // Presses on the pill keep focus where the words are going.
      onMouseDown={(event) => event.preventDefault()}
    >
      <style>{PULSE_KEYFRAMES}</style>
      {children}
    </div>
  )
}
