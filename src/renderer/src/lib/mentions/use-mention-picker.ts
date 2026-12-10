import type { Element, Mention } from '@shared/elements'
import { pending } from '@shared/assets/pending'
import type { PickerKey, PickerState } from './picker-state'

export type MentionPickerController = {
  state: PickerState
  /** Call on every textarea change and caret move. */
  onTextChange: (text: string, caret: number) => void
  /** Call from the textarea's keydown; when `handled`, the composer calls `preventDefault()`. */
  onKey: (key: PickerKey) => { handled: boolean; picked?: Mention }
  /** A row click: returns the new text and caret after `applyMention`. */
  pick: (index: number, text: string, caret: number) => { text: string; caret: number; mention: Mention }
  close: () => void
}

/**
 * Glue for W4's composer: holds `PickerState`, runs `findMentionTrigger` → `pickerQuery` → `pickerKey`.
 * `elements` comes from `elements:list` (refreshed on `elements:changed`), so filtering is local and instant.
 * No logic of its own beyond wiring the pure functions (tested there).
 */
export function useMentionPicker(elements: readonly Element[]): MentionPickerController {
  return pending('useMentionPicker', elements)
}
