import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'
import { TargetId } from './targets'

/** The brief slots, in the order they are written to `state.brief` as `Label: value` lines. */
export const BRIEF_SLOTS = [
  ['goal', 'Goal'],
  ['audience', 'Audience'],
  ['destination', 'Destination'],
  ['length', 'Length'],
  ['tone', 'Tone'],
  ['mustInclude', 'Must include'],
  ['avoid', 'Avoid'],
  ['other', 'Other'],
] as const

const slot = z.string().trim().max(400)

/** Omitted slots keep their value; an empty string clears one; `replace` clears every slot not given. */
export const UpdateBriefInput = z
  .object({
    goal: slot.optional(),
    audience: slot.optional(),
    /** A design target id (`@shared/design-targets`), or free words when no target fits (for example "a 4K wall screen"). */
    destination: z.union([TargetId, slot]).optional(),
    length: slot.optional(),
    tone: slot.optional(),
    mustInclude: slot.optional(),
    avoid: slot.optional(),
    other: z.string().trim().max(1500).optional(),
    replace: z.boolean().default(false),
  })
  .refine((v) => BRIEF_SLOTS.some(([key]) => v[key] !== undefined), {
    message: 'Give at least one brief slot.',
  })
export type UpdateBriefInput = z.infer<typeof UpdateBriefInput>

/** Writes state only with `ctx.updateState(state => ...)` (runs under the session lock; never read-then-write). */
export const updateBriefManifest = ToolManifest.parse({
  name: 'studio_update_brief',
  pack: 'studio',
  version: '1.0.0',
  label: 'Updating the brief',
  summary:
    'Set or change the session brief: goal, audience, destination, length, tone, must-include and avoid.',
  description:
    'Writes the brief that is shown to you at the start of every turn, so it survives long chats. Call it when the user states or changes what they want. Only the slots you give change; an empty string clears a slot; replace=true starts a new brief. Destination should be a design target id such as youtube-short (see studio_destination_presets).',
  keywords: [
    'brief',
    'goal',
    'audience',
    'tone',
    'requirements',
    'remember',
    'update',
    'destination',
  ],
  examples: [
    'it is for small bakery owners on Instagram',
    'actually make it 30 seconds and more playful',
    'the video must show our logo at the end',
  ],
  core: true,
  risk: 'local',
})

export const updateBrief = defineTool({
  manifest: updateBriefManifest,
  input: UpdateBriefInput,
  run: async () => notImplemented('studio_update_brief'),
})
