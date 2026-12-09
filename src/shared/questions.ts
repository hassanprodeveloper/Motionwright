import { z } from 'zod'

const id = z.string().min(1).max(60)

export const QuestionOption = z.object({
  id,
  label: z.string().trim().min(1).max(80),
  description: z.string().trim().max(200).optional(),
  /** The agent's best suggestion; shown first with a badge. */
  recommended: z.boolean().optional(),
  /** Why it is recommended, in a few words. */
  reason: z.string().trim().min(1).max(160).optional(),
})
export type QuestionOption = z.infer<typeof QuestionOption>

export const Question = z.object({
  id,
  /** Short chip label, at most 12 characters (as in Claude Code's AskUserQuestion). */
  header: z.string().trim().min(1).max(12),
  question: z.string().trim().min(1).max(240),
  multiSelect: z.boolean().optional(),
  options: z.array(QuestionOption).min(2).max(4),
  /** The user may always type their own answer ("Something else"). */
  allowOther: z.boolean().default(true),
  placeholder: z.string().trim().max(80).optional(),
})
export type Question = z.infer<typeof Question>

export const Answer = z.object({
  questionId: id,
  optionIds: z.array(z.string()),
  /** The user's own words; used instead of or next to the picked options. */
  other: z.string().optional(),
  /** The user chose to skip this question; the agent decides for itself. */
  skipped: z.boolean().optional(),
})
export type Answer = z.infer<typeof Answer>

const unique = (xs: readonly string[]): boolean => new Set(xs).size === xs.length

/** What the agent sends to ask_questions: 1-4 questions with 2-4 options, a first recommended option on each. */
export const AskQuestionsInput = z
  .object({
    title: z.string().trim().max(80).optional(),
    questions: z.array(Question).min(1).max(4),
  })
  .superRefine((v, ctx) => {
    const bad = (message: string): void => ctx.addIssue({ code: 'custom', message })
    if (!unique(v.questions.map((q) => q.id))) bad('Question ids must be unique.')
    for (const q of v.questions) {
      if (!unique(q.options.map((o) => o.id))) bad(`Option ids of "${q.id}" must be unique.`)
      const rec = q.options.filter((o) => o.recommended)
      if (rec.length !== 1 || q.options[0]?.recommended !== true)
        bad(`Question "${q.id}" needs exactly one recommended option, and it must be the first.`)
      if (rec[0] && !rec[0].reason) bad(`The recommended option of "${q.id}" needs a short reason.`)
    }
  })
export type AskQuestionsInput = z.infer<typeof AskQuestionsInput>

/** The answer as one line: option labels, then free text. */
export function answerText(q: Question, a: Answer): string {
  if (a.skipped) return 'skipped'
  const labels = a.optionIds.map((i) => q.options.find((o) => o.id === i)?.label ?? i)
  const own = a.other?.trim()
  return [...labels, ...(own ? [own] : [])].join('; ')
}

/** One readable "- question: answer" line per answered question. */
export function answersText(qs: readonly Question[], answers: readonly Answer[]): string {
  return qs
    .flatMap((q) => {
      const a = answers.find((x) => x.questionId === q.id)
      return a ? [`- ${q.question}: ${answerText(q, a)}`] : []
    })
    .join('\n')
}

/** Why a set of answers is not acceptable, or undefined when it is. */
export function validateAnswers(
  qs: readonly Question[],
  answers: readonly Answer[],
): string | undefined {
  for (const q of qs) {
    const a = answers.find((x) => x.questionId === q.id)
    if (a?.skipped) continue
    if (!a || (a.optionIds.length === 0 && !a.other?.trim())) return `Please answer "${q.header}".`
    if (a.optionIds.some((i) => !q.options.some((o) => o.id === i)))
      return `Unknown option for "${q.header}".`
    if (!q.multiSelect && a.optionIds.length > 1) return `Pick only one option for "${q.header}".`
    if (a.other?.trim() && !q.allowOther) return `"${q.header}" takes no typed answer.`
  }
  if (answers.some((a) => !qs.some((q) => q.id === a.questionId))) return 'Unknown question.'
  return undefined
}
