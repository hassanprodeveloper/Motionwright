import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { postFrames, MAX_FRAMES } from '../../chat-frames'
import { defineTool } from '../../types'

export const JobsUpdateInput = z.object({
  text: z.string().trim().min(1).max(600),
  title: z.string().trim().min(1).max(80).optional(),
  frames: z
    .array(z.object({ path: z.string().min(1), label: z.string().max(60).optional() }))
    .max(MAX_FRAMES)
    .optional(),
})

export const jobsUpdateManifest = ToolManifest.parse({
  name: 'jobs_update',
  pack: 'jobs',
  version: '1.0.0',
  label: 'Posting an update',
  summary:
    'Post a short progress note to the chat, with optional frames or images, so the user can see what is happening during long work.',
  description:
    'Shows the user a plain-words update right now: what you are doing, what you found, or a problem and what you will try next. Add up to 12 png or jpg images from this chat’s folder (frames, screenshots, contact sheets) as a strip. Call it before each long step (voiceover, render, export) and after each finished scene or verify, and when something goes wrong. Keep it to one or two sentences; say real facts only.',
  keywords: [
    'update',
    'progress',
    'status',
    'tell user',
    'show frames',
    'preview',
    'screenshot',
    'note',
  ],
  examples: [
    'show the user the frames so far',
    'tell the user the render started',
    'report a problem',
  ],
  core: false,
  risk: 'local',
})

/** `jobs_update`: a note (and optional frame strip) in the chat while work runs (spec 062 S3). */
export const jobsUpdate = defineTool({
  manifest: jobsUpdateManifest,
  input: JobsUpdateInput,
  run: async (input, ctx) => {
    if (input.frames?.length) {
      const r = await postFrames(ctx, {
        title: input.title ?? 'Progress',
        caption: input.text,
        files: input.frames,
      })
      if (!r.ok)
        return {
          status: 'error',
          error: r.error,
          fix: 'Pass png or jpg files inside this chat’s folder.',
        }
      return { status: 'ok', summary: `Posted the update with ${r.shown} image(s).`, handles: [] }
    }
    await ctx.emit({ type: 'note', at: Date.now(), id: randomUUID(), text: input.text })
    return { status: 'ok', summary: 'Posted the update.', handles: [] }
  },
})
