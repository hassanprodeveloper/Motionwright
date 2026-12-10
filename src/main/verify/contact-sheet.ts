import { join } from 'node:path'
import type { CreativeHost } from './host'
import { notImplemented } from '../harness/not-implemented'

/** Contact sheet (spec 051): one small PNG grid the agent looks at instead of full media. */
export const CONTACT_SHEET_WIDTH = 1280
export const DEFAULT_VIDEO_FRAMES = 6
/** Sizes a logo is shown at, to judge legibility small. */
export const LOGO_PREVIEW_SIZES = [16, 32, 64, 256] as const

export const contactSheetPath = (sessionDir: string, outputId: string, versionId: string): string =>
  join(sessionDir, 'verify', outputId, versionId, 'contact-sheet.png')

/** `count` times evenly spread over (0, seconds), never the exact end (the last frame may be black). */
export const frameTimes: (seconds: number, count: number) => number[] = () =>
  notImplemented('frameTimes')

export type SheetCell = { src: string; label: string; width?: number; height?: number }

/**
 * A static page laying the cells out in a grid CONTACT_SHEET_WIDTH wide, each with its label under it
 * (time, page number or pixel size). Local file srcs only; escapes labels.
 */
export const contactSheetHtml: (cells: readonly SheetCell[], columns: number) => string = () =>
  notImplemented('contactSheetHtml')

/** Writes the page to a temp file next to `out` and screenshots it with Chrome; returns `out`. */
export const makeContactSheet: (
  host: CreativeHost,
  req: {
    browser: string
    cells: readonly SheetCell[]
    columns: number
    out: string
    signal: AbortSignal
  },
) => Promise<string> = () => notImplemented('makeContactSheet')

/** ffmpeg args that grab one frame at `seconds` as a PNG scaled to `width` px wide. */
export const keyframeArgs: (
  video: string,
  seconds: number,
  out: string,
  width: number,
) => string[] = () => notImplemented('keyframeArgs')
