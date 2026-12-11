import type { ToolContext } from '../tools/types'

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

export const notInstalled = (id: CreativeModule): string =>
  `${MODULE_LABELS[id]} is not installed. Open Setup to install it, then retry.`

export async function requireModule(
  modulePath: ModulePath,
  id: CreativeModule,
): Promise<ModuleLookup> {
  const path = await modulePath(id)
  return path ? { ok: true, path } : { ok: false, error: notInstalled(id) }
}

/** The bundled HyperFrames CLI plus the tools it needs; looked up in the order hyperframes, browser, ffmpeg,
 * ffprobe, and the first missing module is named. */
export type HyperframesTools = { script: string; browser: string; ffmpeg: string; ffprobe: string }

export async function hyperframesTools(
  modulePath: ModulePath,
): Promise<{ ok: true; tools: HyperframesTools } | { ok: false; error: string }> {
  const order = ['hyperframes', 'browser', 'ffmpeg', 'ffprobe'] as const
  const found: string[] = []
  for (const id of order) {
    const r = await requireModule(modulePath, id)
    if (!r.ok) return r
    found.push(r.path)
  }
  const [script, browser, ffmpeg, ffprobe] = found as [string, string, string, string]
  return { ok: true, tools: { script, browser, ffmpeg, ffprobe } }
}
