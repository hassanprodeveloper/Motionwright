import { notImplemented } from '../../../harness/not-implemented'
import type { Cue, Word } from './schemas'

export const CUE_MAX_SECONDS = 3.5
export const CUE_MIN_SECONDS = 0.8
export const LINE_CHARS = { landscape: 32, portrait: 24 } as const

/**
 * Caption cues from word times (carried over from spec 008): at most two lines of 32 characters (24 on
 * portrait canvases), at most 3.5 s and at least 0.8 s without overlapping the next cue; cues end after
 * sentence punctuation first, then after a comma once a line is full. Times come from the audio.
 */
export const buildCues = (words: readonly Word[], opts: { portrait: boolean }): Cue[] =>
  notImplemented(`buildCues(${words.length}, ${opts.portrait})`)
