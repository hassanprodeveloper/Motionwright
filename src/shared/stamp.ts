import { z } from 'zod'

/** Milliseconds since the epoch (`Date.now()`), set by main when a block is saved (spec 024). Absent in old chats. */
export const Stamp = z.number().int().nonnegative().optional()
