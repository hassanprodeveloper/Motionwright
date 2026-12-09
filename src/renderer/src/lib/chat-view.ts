import type { MessageBlock } from '@shared/blocks'
import type { ChatStatus } from '@shared/chat'

type Form = Extract<MessageBlock, { type: 'form' }>
type Choices = Extract<MessageBlock, { type: 'choices' }>

export type SummaryRow = { label: string; value: string }

/** The read-only rows a sent form collapses to: one per field that has a value. */
export function formSummary(block: Form): SummaryRow[] {
  const values = block.values
  if (!values) return []
  return block.fields.flatMap((f): SummaryRow[] => {
    const v = values[f.name]
    if (f.kind === 'toggle') return [{ label: f.label, value: v === true ? 'On' : 'Off' }]
    if (typeof v !== 'string' || !v.trim()) return []
    if (f.kind === 'select')
      return [{ label: f.label, value: f.options.find((o) => o.value === v)?.label ?? v }]
    return [{ label: f.label, value: v.trim() }]
  })
}

/** Labels of the chosen options, in option order; empty until the user answered. */
export function choiceSummary(block: Choices): string {
  const chosen = new Set(block.selected ?? [])
  return block.options
    .filter((o) => chosen.has(o.id))
    .map((o) => o.label)
    .join(', ')
}

export const decisionLabel = (d: 'approved' | 'changes-requested'): string =>
  d === 'approved' ? 'Approved' : 'Changes requested'

export type ComposerView = { canSend: boolean; isStopShown: boolean; isDisabled: boolean }

/** Send becomes Stop while Claude works; nothing can be typed before the chat has loaded. */
export function composerView(status: ChatStatus, isOpened: boolean, draft: string): ComposerView {
  return {
    canSend: isOpened && status === 'idle' && draft.trim().length > 0,
    isStopShown: status === 'thinking',
    isDisabled: !isOpened,
  }
}
