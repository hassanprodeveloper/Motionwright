import type { FormField, FormValues, MessageBlock } from '@shared/blocks'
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

/** Stop shows while Claude works, but typing and sending stay open (a message then waits in the queue). */
export function composerView(
  status: ChatStatus,
  isOpened: boolean,
  draft: string,
  imageCount = 0,
): ComposerView {
  return {
    canSend: isOpened && (draft.trim().length > 0 || imageCount > 0),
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

export type FormStatus = 'pending' | 'sent' | 'answered-in-chat'

/** A form the user answered in the message box no longer waits and is not sent. */
export function formStatus(block: Form): FormStatus {
  if (block.superseded) return 'answered-in-chat'
  return block.isSubmitted ? 'sent' : 'pending'
}

/** The values a pending form starts with: its toggles, select and text defaults the agent filled in. */
export const initialValues = (fields: readonly FormField[]): FormValues =>
  Object.fromEntries(
    fields.flatMap((f): [string, string | boolean][] => {
      if (f.kind === 'toggle') return f.defaultOn ? [[f.name, true]] : []
      return f.defaultValue ? [[f.name, f.defaultValue]] : []
    }),
  )

/**
 * The status line under a user message, as in the template: only the newest one has it. "sent" while
 * Claude works and has not answered yet, "delivered" once it has (or when nothing is running).
 */
export function userMessageNote(
  blocks: readonly MessageBlock[],
  index: number,
  status: ChatStatus,
): 'sent' | 'delivered' | undefined {
  const b = blocks[index]
  if (b?.type !== 'text' || b.role !== 'user') return undefined
  const rest = blocks.slice(index + 1)
  if (rest.some((x) => x.type === 'text' && x.role === 'user')) return undefined
  const isAnswered = rest.some((x) => !(x.type === 'text' && x.role === 'user'))
  return status === 'thinking' && !isAnswered ? 'sent' : 'delivered'
}

/**
 * What the transcript shows when nothing is running: a block still marked as streaming (a crash or a
 * reload left it so) is finished, and a tool call still marked running is shown as stopped.
 */
export function settleBlocks(blocks: MessageBlock[], isWorking: boolean): MessageBlock[] {
  if (isWorking) return blocks
  return blocks.map((b) => {
    if ((b.type === 'text' || b.type === 'thinking') && b.streaming)
      return { ...b, streaming: false }
    if (b.type === 'tool-call' && b.state === 'running') return { ...b, state: 'failed' }
    return b
  })
}
