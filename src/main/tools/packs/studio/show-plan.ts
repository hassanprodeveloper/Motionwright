import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { CARD_OPEN } from './ask-questions'
import type { StudioDeps } from './deps'

export const SHOW_PLAN_STOP =
  'Plan shown. Stop here and wait for the user to approve it or ask for changes. Do not build yet.'

export const ShowPlanInput = z.object({
  title: z.string().trim().min(1).max(80),
  /** One or two sentences: what will be made, for where, how long. */
  summary: z.string().trim().min(1).max(600),
  steps: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        detail: z.string().trim().max(300).optional(),
      }),
    )
    .min(1)
    .max(20),
})
export type ShowPlanInput = z.infer<typeof ShowPlanInput>

/** Writes state only with `ctx.updateState(state => ...)` (runs under the session lock; never read-then-write). */
export const showPlanManifest = ToolManifest.parse({
  name: 'studio_show_plan',
  pack: 'studio',
  version: '1.0.0',
  label: 'Showing the plan',
  summary:
    'Show a step plan card for the user to approve before building; also sets the session plan checklist.',
  description:
    'Shows a plan card (title, summary, 1-20 steps) and ends your turn until the user approves or asks for changes. The steps become the session plan, kept across compaction; tick them off with studio_update_plan as you work. Use before any long or costly build (a video, a set of images). Refused while another questions card or plan is waiting.',
  keywords: ['plan', 'steps', 'approve', 'outline', 'storyboard', 'checklist', 'proposal'],
  examples: [
    'show me the plan first',
    'what will you make before you start?',
    'outline the scenes for my approval',
  ],
  core: true,
  risk: 'local',
})

export const createShowPlan = (deps: StudioDeps) =>
  defineTool({
    manifest: showPlanManifest,
    input: ShowPlanInput,
    run: async (input, ctx) => {
      if (await deps.openCard(ctx.session.id))
        return { status: 'error', error: CARD_OPEN, fix: 'Wait for the user to answer first.' }
      await ctx.emit({
        type: 'plan',
        at: deps.now(),
        id: deps.newId(),
        title: input.title,
        summary: input.summary,
        steps: input.steps,
      })
      await ctx.updateState(() => ({
        plan: input.steps.map((s) => ({ title: s.title, done: false })),
      }))
      return { status: 'needs-input', summary: SHOW_PLAN_STOP }
    },
  })
