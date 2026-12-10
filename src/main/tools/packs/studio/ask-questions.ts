import { AskQuestionsInput } from '@shared/questions'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { StudioDeps } from './deps'

export const ASK_QUESTIONS_STOP =
  'Questions shown. Stop here and wait: the user answers in the card or in the message box. Do not plan or build yet.'
export const CARD_OPEN =
  'A questions card or plan is already waiting for the user. Do not ask again; wait for the answer.'

export const askQuestionsManifest = ToolManifest.parse({
  name: 'studio_ask_questions',
  pack: 'studio',
  version: '1.0.0',
  label: 'Asking you a few questions',
  summary:
    'Ask the user 1-4 clarifying questions in one card, each with a recommended option and a free "Other" answer.',
  description:
    'Shows one questions card in the chat and ends your turn until the user answers. Ask only when the request can be read in clearly different ways (purpose and platform, audience, length and ratio, brand kit, must-include assets, tone). 1 to 4 questions, 2 to 4 options each. The first option is your recommendation, marked recommended with a short reason. The user can always type their own answer. Refused while another questions card or plan is waiting.',
  keywords: ['ask', 'question', 'clarify', 'options', 'choose', 'confirm', 'brief', 'preference'],
  examples: [
    'make me a video about our launch',
    'I need something for social, not sure what format',
    'which style should the thumbnail have?',
  ],
  core: true,
  risk: 'local',
})

export const createAskQuestions = (deps: StudioDeps) =>
  defineTool({
    manifest: askQuestionsManifest,
    input: AskQuestionsInput,
    run: async (input, ctx) => {
      if (await deps.openCard(ctx.session.id))
        return { status: 'error', error: CARD_OPEN, fix: 'Wait for the user to answer first.' }
      await ctx.emit({
        type: 'questions',
        at: deps.now(),
        id: deps.newId(),
        ...(input.title ? { title: input.title } : {}),
        questions: input.questions,
      })
      return { status: 'needs-input', summary: ASK_QUESTIONS_STOP }
    },
  })
