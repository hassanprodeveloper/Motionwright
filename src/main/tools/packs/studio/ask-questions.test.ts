import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createAskQuestions } from './ask-questions'
import type { OpenCard, StudioDeps } from './deps'
import { fakeCtx } from './fakes'
import { createShowPlan } from './show-plan'

const deps = (open?: OpenCard): StudioDeps => ({
  openCard: async () => open,
  newId: randomUUID,
  now: () => 5,
})
const input = {
  title: 'A few choices',
  questions: [
    {
      id: 'format',
      header: 'Format',
      question: 'Where will it be posted?',
      options: [
        { id: 'short', label: 'YouTube Short', recommended: true, reason: 'You mentioned YouTube' },
        { id: 'reel', label: 'Instagram Reel' },
      ],
    },
  ],
}

describe('studio_ask_questions (spec 052)', () => {
  it('AC-4: emits one questions card with the questions and returns needs-input telling the agent to stop', async () => {
    const tool = createAskQuestions(deps())
    const ctx = await fakeCtx()
    const out = await tool.run(tool.input.parse(input), ctx)
    expect(out.status).toBe('needs-input')
    expect(ctx.blocks).toHaveLength(1)
    const block = ctx.blocks[0]
    expect(block?.type).toBe('questions')
    if (block?.type !== 'questions') return
    expect(block.title).toBe('A few choices')
    expect(block.questions[0]?.options[0]?.recommended).toBe(true)
    expect(block.questions[0]?.allowOther).toBe(true)
    expect(block.answers).toBeUndefined()
    if (out.status === 'needs-input') expect(out.summary).toMatch(/wait/i)
  })

  it.each(['questions', 'plan'] as const)(
    'AC-5: refuses with an error and no card while a %s card is open',
    async (open) => {
      const plan0 = [{ title: 'Keep me', done: true }]
      const ctx = await fakeCtx({ plan: plan0 })
      const ask = createAskQuestions(deps(open))
      const plan = createShowPlan(deps(open))
      expect((await ask.run(ask.input.parse(input), ctx)).status).toBe('error')
      const planInput = { title: 'Plan', summary: 'A short', steps: [{ title: 'Write' }] }
      expect((await plan.run(plan.input.parse(planInput), ctx)).status).toBe('error')
      expect(ctx.blocks).toHaveLength(0)
      expect(ctx.session.state.plan).toEqual(plan0)
    },
  )
})
