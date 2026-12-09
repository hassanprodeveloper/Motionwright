import { z } from 'zod'
import { BRIEF_MAX, BriefCheck } from '../design-brief'

/** Design brief channels (spec 014), spread into the main contract. */
export const briefContract = {
  /** The design brief of a generation as Markdown, built from its saved state (spec 014). */
  'brief:build': { input: z.object({ id: z.uuid() }), output: z.object({ markdown: z.string() }) },
  /** Opens a save dialog in main for the brief as a .md file; `saved` is false when cancelled. */
  'brief:save': {
    input: z.object({ id: z.uuid(), markdown: z.string().max(BRIEF_MAX).optional() }),
    output: z.object({ saved: z.boolean() }),
  },
  /** Checks pasted text without changing anything: which part failed, or a one-line summary. */
  'brief:validate': { input: z.object({ markdown: z.string() }), output: BriefCheck },
  /** Applies a pasted brief to an existing generation (chat paste); returns what was left out. */
  'brief:apply': {
    input: z.object({ id: z.uuid(), markdown: z.string().max(BRIEF_MAX) }),
    output: z.object({ notices: z.array(z.string()) }),
  },
} as const
