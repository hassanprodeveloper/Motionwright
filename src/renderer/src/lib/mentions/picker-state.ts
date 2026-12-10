import type { Element, Mention } from '@shared/elements'
import { pending } from '@shared/assets/pending'
import type { MentionTrigger } from './mention-view'

/** The @-mention picker as plain data, so the composer (W4) and tests drive it without a DOM. */
export type PickerState = {
  open: boolean
  trigger?: MentionTrigger
  /** Ranked by `searchElements`, at most MENTION_RESULTS. */
  items: Element[]
  /** Highlighted row; 0 when the list changes. */
  active: number
}

export const CLOSED: PickerState = { open: false, items: [], active: 0 }

/**
 * After every text or caret change: closed when there is no trigger, else open with the elements ranked
 * for the query. A query that changed resets `active` to 0. An open picker with no items stays open (it
 * shows "No elements match").
 */
export const pickerQuery = (
  state: PickerState,
  trigger: MentionTrigger | undefined,
  elements: readonly Element[],
): PickerState => pending('pickerQuery', state, trigger, elements)

export type PickerKey = 'ArrowDown' | 'ArrowUp' | 'Enter' | 'Tab' | 'Escape'

/**
 * A key while the picker is open. Down/Up move and wrap; Enter or Tab pick the active item (`picked`,
 * state closes); Escape closes. `handled` tells the composer to `preventDefault` (so Enter does not send).
 * When closed, or Enter with no items, nothing is handled.
 */
export const pickerKey = (
  state: PickerState,
  key: PickerKey,
): { state: PickerState; picked?: Mention; handled: boolean } => pending('pickerKey', state, key)

/** The Mention of one element (what the composer sends with the message). */
export const toMention = (element: Pick<Element, 'id' | 'kind' | 'name'>): Mention =>
  pending('toMention', element)
