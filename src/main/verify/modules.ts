import type { ToolContext } from '../tools/types'
import { notImplemented } from '../harness/not-implemented'

/** Module ids (src/main/modules/manifests) and the names the user sees in "<X> is not installed". */
export const MODULE_LABELS = {
  browser: 'Chrome',
  ffmpeg: 'ffmpeg',
  ffprobe: 'ffprobe',
  hyperframes: 'HyperFrames',
} as const
export type CreativeModule = keyof typeof MODULE_LABELS

type ModulePath = ToolContext['modulePath']

/** A program path, or the plain error "<X> is not installed. Open Setup to install it, then retry." */
export type ModuleLookup = { ok: true; path: string } | { ok: false; error: string }

export const requireModule: (
  modulePath: ModulePath,
  id: CreativeModule,
) => Promise<ModuleLookup> = () => notImplemented('requireModule')

/** The bundled HyperFrames CLI plus the tools it needs; looked up in the order hyperframes, browser, ffmpeg,
 * ffprobe, and the first missing module is named. */
export type HyperframesTools = { script: string; browser: string; ffmpeg: string; ffprobe: string }

export const hyperframesTools: (
  modulePath: ModulePath,
) => Promise<{ ok: true; tools: HyperframesTools } | { ok: false; error: string }> = () =>
  notImplemented('hyperframesTools')
