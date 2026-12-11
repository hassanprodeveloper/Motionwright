import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'

const index = z.number().int().min(0).max(19)

/** Indexes are 0-based positions in `state.plan`. `steps` replaces the plan (all not done). */
export const UpdatePlanInput = z
  .object({
    done: z.array(index).max(20).optional(),
    undone: z.array(index).max(20).optional(),
    steps: z.array(z.string().trim().min(1).max(120)).min(1).max(20).optional(),
  })
  .refine((v) => v.done !== undefined || v.undone !== undefined || v.steps !== undefined, {
    message: 'Give done, undone or steps.',
  })
export type UpdatePlanInput = z.infer<typeof UpdatePlanInput>

/** Writes state only with `ctx.updateState(state => ...)` (runs under the session lock; never read-then-write). */
export const updatePlanManifest = ToolManifest.parse({
  name: 'studio_update_plan',
  pack: 'studio',
  version: '1.0.0',
  label: 'Updating the plan',
  summary:
    'Tick off plan steps as done (or undo), or replace the session plan checklist with new steps.',
  description:
    'Updates the session plan that is shown to you at the start of every turn. Mark steps done by their 0-based index as you finish them, so a resumed session knows where it is. Pass steps to replace the plan after the user changed it. Does not show a card; use studio_show_plan when the user must approve.',
  keywords: ['plan', 'progress', 'step', 'done', 'checklist', 'status', 'todo'],
  examples: [
    'mark the script step as done',
    'how far along is the plan?',
    'we changed the plan, update the steps',
  ],
  core: true,
  risk: 'local',
})

export const updatePlan = defineTool({
  manifest: updatePlanManifest,
  input: UpdatePlanInput,
  run: async ({ done, undone, steps }, ctx) => {
    let problem: string | undefined
    const session = await ctx.updateState((state) => {
      problem = undefined
      if (steps) return { plan: steps.map((title) => ({ title, done: false })) }
      const bad = [...(done ?? []), ...(undone ?? [])].find((i) => i >= state.plan.length)
      if (state.plan.length === 0) problem = 'There is no plan yet.'
      else if (bad !== undefined)
        problem = `Step ${bad} does not exist (the plan has ${state.plan.length}).`
      if (problem) return {}
      return {
        plan: state.plan.map((s, i) => ({
          ...s,
          done: done?.includes(i) ? true : undone?.includes(i) ? false : s.done,
        })),
      }
    })
    if (problem)
      return {
        status: 'error',
        error: problem,
        fix: 'Use 0-based step numbers from the plan, or pass steps to write a new plan.',
      }
    const finished = session.state.plan.filter((s) => s.done).length
    return {
      status: 'ok',
      summary: `Plan: ${finished} of ${session.state.plan.length} steps done.`,
      handles: [],
    }
  },
})
