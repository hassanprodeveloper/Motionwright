import type { MessageBlock, UserMessage } from '@shared/blocks'
import { answersText } from '@shared/questions'

/** Turns what the user did in the chat into the plain-text message the agent receives. */
export function describeUserMessage(msg: UserMessage, blocks: readonly MessageBlock[]): string {
  if (msg.kind === 'text') return msg.text
  if (msg.kind === 'form') {
    const form = blocks.find((b) => b.type === 'form' && b.id === msg.formId)
    const labels = new Map(form?.type === 'form' ? form.fields.map((f) => [f.name, f.label]) : [])
    const rows = Object.entries(msg.values).map(
      ([k, v]) => `- ${labels.get(k) ?? k}: ${String(v) || '(none)'}`,
    )
    return `The user submitted the form "${form?.type === 'form' ? form.title : msg.formId}":\n${rows.join('\n')}`
  }
  if (msg.kind === 'choice') {
    const block = blocks.find((b) => b.type === 'choices' && b.id === msg.choicesId)
    const names = msg.selected.map(
      (s) =>
        (block?.type === 'choices' ? block.options.find((o) => o.id === s)?.label : undefined) ?? s,
    )
    return `The user chose: ${names.join(', ')}`
  }
  if (msg.kind === 'questions') {
    const card = blocks.find((b) => b.type === 'questions' && b.id === msg.questionsId)
    const qs = card?.type === 'questions' ? card.questions : []
    const json = JSON.stringify(
      msg.answers.map((a) => ({ ...a, question: qs.find((q) => q.id === a.questionId)?.question })),
    )
    return `The user answered your questions:\n${answersText(qs, msg.answers)}\nStructured answers: ${json}\nUse these answers, never ask them again and continue the work.`
  }
  if (msg.kind === 'palette')
    return 'The user applied one of the palettes you showed; its colours are now in the draft. Carry on with the rest of the kit; do not suggest palettes again unless asked.'
  if (msg.kind === 'result-decision') {
    const shown = blocks.find((b) => b.type === 'result' && b.id === msg.resultId)
    const what = shown?.type === 'result' && shown.stage === 'final' ? 'final video' : 'draft'
    return msg.decision === 'approved'
      ? `The user approved the ${what}.`
      : `The user watched the ${what} and asked for changes${msg.note ? `: ${msg.note}` : '.'} Update the current composition with write_files, then call render for a new draft.`
  }
  return msg.decision === 'approved'
    ? 'The user approved the plan. Build it now: write the composition with write_files, then call render to make a draft for the user to watch.'
    : `The user asked for changes to the plan${msg.note ? `: ${msg.note}` : '.'}`
}

/** The one-line request a message makes when the user wants something changed; undefined for anything else. */
export function requestOf(msg: UserMessage): string | undefined {
  if (msg.kind === 'text') return msg.text
  if (msg.kind === 'result-decision' && msg.decision === 'changes-requested') return msg.note
  return undefined
}

/** Last few chat lines, handed to the agent only when a lost CLI session is rebuilt. */
export function transcriptOf(blocks: readonly MessageBlock[], limit = 4000): string {
  const lines = blocks.flatMap((b) =>
    b.type === 'text'
      ? [
          `${b.role === 'user' ? 'User' : 'Agent'}: ${b.text}${b.attachments?.length ? ` [attached ${String(b.attachments.length)} image(s): ${b.attachments.map((a) => a.name).join(', ')}]` : ''}`,
        ]
      : [],
  )
  const kept: string[] = []
  let used = 0
  for (const line of lines.reverse()) {
    if (used + line.length > limit) break
    kept.unshift(line)
    used += line.length + 1
  }
  return kept.join('\n')
}
