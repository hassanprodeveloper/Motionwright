import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'

/** Matches `SessionState.notes` (kernel): at most 50 lines of at most 300 characters, newest last. */
export const NOTES_MAX = 50
export const NOTE_MAX_CHARS = 300

export const NoteInput = z.object({ text: z.string().trim().min(1).max(NOTE_MAX_CHARS) })
export type NoteInput = z.infer<typeof NoteInput>

/** Writes state only with `ctx.updateState(state => ...)` (runs under the session lock; never read-then-write). */
export const noteManifest = ToolManifest.parse({
  name: 'studio_note',
  pack: 'studio',
  version: '1.0.0',
  label: 'Keeping a note',
  summary:
    'Keep a short fact for this session: a decision, a user correction or a preference to remember.',
  description:
    'Appends one line (at most 300 characters) to the session notes, which are shown to you at the start of every turn and survive long chats. Use for decisions and corrections ("no red", "logo bottom right"), not for progress (use studio_update_plan). The oldest note is dropped after 50; an exact repeat is ignored.',
  keywords: ['note', 'remember', 'decision', 'correction', 'preference', 'memory', 'keep'],
  examples: [
    'remember that I never want red in my videos',
    'note: the client prefers the second logo',
    "don't forget we agreed on 9:16",
  ],
  core: true,
  risk: 'local',
})

export const note = defineTool({
  manifest: noteManifest,
  input: NoteInput,
  run: async ({ text }, ctx) => {
    await ctx.updateState((state) =>
      state.notes.includes(text) ? {} : { notes: [...state.notes, text].slice(-NOTES_MAX) },
    )
    return { status: 'ok', summary: `Noted: ${text}`, handles: [] }
  },
})
