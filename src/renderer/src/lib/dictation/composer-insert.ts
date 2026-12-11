// Adapted from Orca src/renderer/src/components/dictation/dictation-insertion-target.ts (MIT, © 2026 Lovecast Inc.).
import {
  DICTATION_TEXT_BLOCK_SELECTOR,
  dictationSeparators,
} from '@shared/dictation/transcript-spacing'

/** The text either side of the caret within its own block, so a new paragraph's start has none. */
export function readEditableNeighbours(
  editable: HTMLElement,
): { before: string; after: string } | null {
  const selection = editable.ownerDocument.getSelection()
  const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
  if (!range || !editable.contains(range.commonAncestorContainer)) return null
  const blockOf = (node: Node): Node => {
    const block = (node instanceof Element ? node : node.parentElement)?.closest(
      DICTATION_TEXT_BLOCK_SELECTOR,
    )
    return block && editable.contains(block) ? block : editable
  }
  const before = editable.ownerDocument.createRange()
  before.selectNodeContents(blockOf(range.startContainer))
  before.setEnd(range.startContainer, range.startOffset)
  const after = editable.ownerDocument.createRange()
  after.selectNodeContents(blockOf(range.endContainer))
  after.setStart(range.endContainer, range.endOffset)
  return { before: before.toString(), after: after.toString() }
}

export function spaced(text: string, before: string, after: string): string {
  const { leading, trailing } = dictationSeparators(before, text, after)
  return `${leading}${text}${trailing}`
}

type ComposerInputHandle = { insertText: (text: string) => void; getValue: () => string }

/**
 * Inserts dictated text at the composer's caret, spaced from what is around it. With no caret in the
 * editor (focus left it), the words go after the draft's last character.
 */
export function insertIntoComposer(
  root: HTMLElement,
  handle: ComposerInputHandle | null,
  text: string,
): boolean {
  const editable = root.querySelector<HTMLElement>('[contenteditable="true"]')
  if (!handle || !editable || !editable.isConnected) return false
  const around = readEditableNeighbours(editable) ?? { before: handle.getValue(), after: '' }
  handle.insertText(spaced(text, around.before, around.after))
  return true
}
