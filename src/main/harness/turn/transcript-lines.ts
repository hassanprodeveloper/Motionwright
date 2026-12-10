import type { ChatBlock } from '@shared/chat-blocks'

type Block<T extends ChatBlock['type']> = Extract<ChatBlock, { type: T }>

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim()

/** Every string an answer carries except its question id (picked option ids, own words). */
const answerWords = (answer: Record<string, unknown>): string[] =>
  Object.entries(answer).flatMap(([k, v]) =>
    k === 'questionId'
      ? []
      : typeof v === 'string'
        ? [v]
        : Array.isArray(v)
          ? v.filter((x): x is string => typeof x === 'string')
          : [],
  )

const questionsLines = (b: Block<'questions'>): string[] =>
  b.questions.flatMap((q) => {
    const asked = `Agent asked: ${oneLine(q.question)} (${q.options.map((o) => o.label).join(' / ')})`
    const answer = b.answers?.find((a) => a.questionId === q.id)
    if (!answer) return [asked]
    const labelOf = (w: string): string => q.options.find((o) => o.id === w)?.label ?? w
    const words = answerWords(answer).filter(Boolean).map(labelOf)
    return [asked, `User answered: ${oneLine(words.join(', '))}`]
  })

const planLines = (b: Block<'plan'>): string[] => {
  const steps = b.steps.map((s) => s.title).join('; ')
  const proposed = `Agent proposed plan "${oneLine(b.title)}": ${oneLine(steps)}`
  if (!b.decision) return [proposed]
  return [proposed, `User ${b.decision === 'approved' ? 'approved' : 'asked for changes'}`]
}

/** The transcript lines of one saved chat block (spec 047 AC-22); thinking and turn blocks give none. */
export const blockLines = (b: ChatBlock): string[] => {
  switch (b.type) {
    case 'text': {
      const who = b.role === 'user' ? 'User' : 'Agent'
      const n = b.attachments?.length ?? 0
      const att = n > 0 ? ` [attached ${n} image${n === 1 ? '' : 's'}]` : ''
      return [`${who}: ${b.text.trim()}${att}`]
    }
    case 'tool-call': {
      const detail = b.detail ? `: ${oneLine(b.detail)}` : ''
      const result = b.result ? `: ${oneLine(b.result)}` : ''
      return [`Tool ${b.name}${detail} → ${b.state}${result}`]
    }
    case 'questions':
      return questionsLines(b)
    case 'plan':
      return planLines(b)
    case 'note':
      return [`Note: ${oneLine(b.text)}`]
    case 'job':
      return [`Job started: ${oneLine(b.label)} (${b.jobId})`]
    case 'output': {
      const removed = b.removed ? ', removed' : ''
      return [`Output: ${oneLine(b.title)} (${b.kind}, version ${b.versionId}${removed})`]
    }
    case 'research':
      return [`Research ${b.kind}: ${oneLine(b.query)}`]
    case 'error':
      return [`Error: ${oneLine(b.message)}`]
    default:
      return []
  }
}
