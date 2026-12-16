import { copyFile, mkdir, realpath } from 'node:fs/promises'
import { basename, extname, join, relative, isAbsolute, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { ToolContext } from './types'

export const MAX_FRAMES = 12
const EXT = ['.png', '.jpg', '.jpeg']

export type FramesInput = {
  title: string
  caption?: string
  jobId?: string
  /** Absolute paths, or paths relative to the session folder. */
  files: readonly { path: string; label?: string }[]
}

/**
 * Posts a `frames` chat block: copies each image (png or jpg, inside the session folder only) into
 * `<session>/progress/` and shows it through `app-media://progress/…` (spec 062 AC-4, AC-6).
 * Returns the number of frames shown, or an error text for the first bad path.
 */
export async function postFrames(
  ctx: Pick<ToolContext, 'emit' | 'sessionDir' | 'session'>,
  input: FramesInput,
): Promise<{ ok: true; shown: number } | { ok: false; error: string }> {
  if (input.files.length === 0 || input.files.length > MAX_FRAMES)
    return { ok: false, error: `Give between 1 and ${MAX_FRAMES} images.` }
  const root = await realpath(ctx.sessionDir)
  const dir = join(ctx.sessionDir, 'progress')
  await mkdir(dir, { recursive: true })
  const items: { url: string; label?: string }[] = []
  for (const f of input.files) {
    const abs = isAbsolute(f.path) ? f.path : join(ctx.sessionDir, f.path)
    let real: string
    try {
      real = await realpath(abs)
    } catch {
      return { ok: false, error: `No image at ${f.path}.` }
    }
    const inside = relative(root, real)
    if (!inside || inside.startsWith('..') || inside.startsWith(sep) || isAbsolute(inside))
      return { ok: false, error: `${f.path} is outside this chat's folder.` }
    const ext = extname(real).toLowerCase()
    if (!EXT.includes(ext)) return { ok: false, error: `${f.path} is not a png or jpg image.` }
    const name = `${randomUUID().slice(0, 8)}-${basename(real).replace(/[^\w.-]/g, '_')}`
    await copyFile(real, join(dir, name.replace(/\.jpeg$/i, '.jpg')))
    const served = name.replace(/\.jpeg$/i, '.jpg')
    items.push({
      url: `app-media://progress/${ctx.session.id}/${encodeURIComponent(served)}`,
      ...(f.label ? { label: f.label } : {}),
    })
  }
  await ctx.emit({
    type: 'frames',
    at: Date.now(),
    id: randomUUID(),
    title: input.title,
    ...(input.caption ? { caption: input.caption } : {}),
    ...(input.jobId ? { jobId: input.jobId } : {}),
    items,
  })
  return { ok: true, shown: items.length }
}
