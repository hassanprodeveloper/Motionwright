import type { FormField, MessageBlock } from '@shared/blocks'
import type { ChatBlock } from '@shared/blocks-stream'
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

export type FormGroup = { key: 'brief' | 'options' | 'switches'; fields: FormField[] }

/** Fields grouped the way the card lays them out: free text, then pickers, then switches. */
export function groupFields(fields: readonly FormField[]): FormGroup[] {
  const pick = (f: (x: FormField) => boolean) => fields.filter(f)
  const groups: FormGroup[] = [
    { key: 'brief', fields: pick((f) => f.kind === 'text' || f.kind === 'textarea') },
    { key: 'options', fields: pick((f) => f.kind === 'select') },
    { key: 'switches', fields: pick((f) => f.kind === 'toggle') },
  ]
  return groups.filter((g) => g.fields.length > 0)
}

/**
 * Optional form fields another part of the app may add (prefilled values with where they came from,
 * and a form a chat message already answered). Absent today; the card renders them when present.
 */
export type FormExtras = {
  valueSources?: Record<string, string>
  answeredInChat?: boolean
}

export type FormStatus = 'pending' | 'sent' | 'answered-in-chat'

export function formStatus(block: Form & FormExtras): FormStatus {
  if (block.answeredInChat) return 'answered-in-chat'
  return block.isSubmitted ? 'sent' : 'pending'
}

/** A user message the agent has not answered yet is shown as sent while Claude works. */
export function userMessageNote(
  blocks: readonly ChatBlock[],
  index: number,
  status: ChatStatus,
): string | undefined {
  const b = blocks[index]
  if (status !== 'thinking' || b?.type !== 'text' || b.role !== 'user') return undefined
  return blocks.slice(index + 1).some((x) => !(x.type === 'text' && x.role === 'user'))
    ? undefined
    : 'Sent'
}

/** True when the newest block is already showing live progress (streamed text, reasoning or a running tool). */
export function isLiveTail(blocks: readonly ChatBlock[]): boolean {
  const last = blocks[blocks.length - 1]
  if (!last) return false
  if (last.type === 'text') return last.role === 'agent'
  if (last.type === 'thinking') return !last.isDone
  return last.type === 'tool' && last.state === 'running'
}
