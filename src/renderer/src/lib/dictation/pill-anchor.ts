// Adapted from Orca src/renderer/src/components/dictation/dictation-pill-anchor.ts (MIT, © 2026 Lovecast Inc.).
import { useLayoutEffect, useState } from 'react'
import type { DictationInsertionTarget } from './insertion-target'

/** The composer the words go to; the pill floats just above it. */
export type DictationPillAnchor = { element: HTMLElement }

/** Fixed-position box: `left` is the pill's centre, `bottom` its distance from the window's bottom edge. */
type DictationPillBox = { left: number; bottom: number; width: number }

const PILL_MAX_WIDTH = 440
const PANE_INSET = 16
const ABOVE_GAP = 8

export function dictationPillAnchorFor(
  target: DictationInsertionTarget | null,
): DictationPillAnchor | null {
  return target ? { element: target.root } : null
}

function readPillBox(anchor: DictationPillAnchor): DictationPillBox | null {
  const { element } = anchor
  if (!element.isConnected || !element.checkVisibility({ visibilityProperty: true })) return null
  const rect = element.getBoundingClientRect()
  if (rect.width <= PANE_INSET * 2 || rect.height === 0) return null
  return {
    left: rect.left + rect.width / 2,
    bottom: window.innerHeight - (rect.top - ABOVE_GAP),
    width: Math.min(PILL_MAX_WIDTH, rect.width - PANE_INSET * 2),
  }
}

/** Follows the composer's size; once it's hidden or gone, null puts the pill at the window's bottom centre. */
export function useDictationPillBox(anchor: DictationPillAnchor | null): DictationPillBox | null {
  const [box, setBox] = useState<DictationPillBox | null>(null)
  useLayoutEffect(() => {
    if (!anchor) return
    const update = (): void => setBox(readPillBox(anchor))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(anchor.element)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [anchor])
  return anchor ? box : null
}
