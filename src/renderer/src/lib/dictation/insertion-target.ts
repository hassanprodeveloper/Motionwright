// Adapted from Orca src/renderer/src/components/dictation/dictation-insertion-target.ts (MIT, © 2026 Lovecast Inc.).
// Orca also targets terminals, the browser and any focused field; Motionwright's only target is the chat composer.

/** Where dictated words land: a composer's own spacing-aware insert, and its root for the pill and focus. */
export type DictationInsertionTarget = {
  root: HTMLElement
  /** Inserts spaced from the text around the caret; false when the text did not land. */
  insert: (text: string) => boolean | Promise<boolean>
}

type Registered = DictationInsertionTarget & { focusInput: () => void }

const composerTargets = new Map<HTMLElement, Registered>()

/** A late transcript lands in the composer's draft even after focus left its editor; the composer spaces it. */
export function registerDictationComposerTarget(target: Registered): () => void {
  composerTargets.set(target.root, target)
  return () => {
    if (composerTargets.get(target.root) === target) composerTargets.delete(target.root)
  }
}

function focusedComposer(): Registered | null {
  for (let node: Element | null = document.activeElement; node; node = node.parentElement) {
    const found = node instanceof HTMLElement ? composerTargets.get(node) : undefined
    if (found) return found
  }
  return null
}

/** The composer focus is in; with none focused, the visible composer, which then takes focus. */
export function captureInsertionTarget(): DictationInsertionTarget | null {
  const focused = focusedComposer()
  if (focused) return focused
  for (const candidate of composerTargets.values()) {
    if (
      candidate.root.isConnected &&
      candidate.root.checkVisibility({ visibilityProperty: true })
    ) {
      candidate.focusInput()
      return candidate
    }
  }
  return null
}

export function insertText(text: string, target: DictationInsertionTarget): Promise<boolean> {
  return Promise.resolve(target.insert(text))
}
