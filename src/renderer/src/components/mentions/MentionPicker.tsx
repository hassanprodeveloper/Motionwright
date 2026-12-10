import type { ReactElement } from 'react'
import type { Element, Mention } from '@shared/elements'
import { pending } from '@shared/assets/pending'

export type MentionPickerProps = {
  /** Ranked items from `PickerState.items`. */
  items: readonly Element[]
  /** `PickerState.active`. */
  activeIndex: number
  /** The text after `@`, shown in the empty state ("No elements match "logo""). */
  query: string
  /** Called with the Mention when a row is clicked (keys go through `pickerKey` in the composer). */
  onPick: (mention: Mention) => void
  /** Pointer hover moves the highlight. */
  onActiveChange: (index: number) => void
  /** Click outside. */
  onClose: () => void
  /** Id of the listbox; the composer's textarea points `aria-controls` / `aria-activedescendant` at it. */
  listId: string
}

/**
 * The @-mention list above the prompt box (PRD R7): a `role="listbox"` of rows with the kind icon
 * (`KIND_ICON`), the name and the kind label; the active row has `aria-selected="true"`. Astryx
 * `Popover` + `List`/`Item` + `Icon`; empty state "No elements match "<query>"" with a hint to open the
 * Library. W4 renders it inside the composer.
 */
export function MentionPicker(props: MentionPickerProps): ReactElement {
  return pending('MentionPicker', props)
}

/** DOM id of one row, for `aria-activedescendant`. */
export const mentionOptionId = (listId: string, index: number): string =>
  pending('mentionOptionId', listId, index)
