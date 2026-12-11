import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DESIGN_TARGETS } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { ToolContext } from '../../types'
import { placeAll, resolveElements } from '../../../verify/place'
import { workDir, writeWorkFiles } from '../../../verify/workspace'
import type { ImageWriteInput } from './inputs'

const LAYOUT_HINT = {
  single: 'one page: index.html',
  slides: 'slides/01.html, slides/02.html, …',
  pages: 'index.html with one <section class="page"> per page',
} as const

/** image_write: refuses before writing anything, then files, design.json and assets. */
export async function imageWrite(input: ImageWriteInput, ctx: ToolContext): Promise<ToolOutcome> {
  const elements = await resolveElements(ctx.elements, input.elements)
  if (!elements.ok) return elements.outcome
  const root = workDir(ctx.sessionDir, 'image', input.name)
  const written = await writeWorkFiles(root, input.files)
  if (!written.ok) {
    return {
      status: 'error',
      error: written.error,
      fix: 'Use relative paths inside the work folder, like index.html or slides/01.html.',
    }
  }
  const design = { target: input.target, ...(input.size ? { size: input.size } : {}) }
  await writeFile(join(root, 'design.json'), JSON.stringify(design, null, 2))
  const placed = await placeAll(root, elements.items)
  if (!placed.ok)
    return { status: 'error', error: placed.error, fix: 'Check the element and the asset name.' }
  const t = DESIGN_TARGETS[input.target]
  const c = input.size ?? t.canvas
  const s = t.safe
  const safe = `keep text ${Math.round(s.top * c.height)} px from the top, ${Math.round(s.right * c.width)} right, ${Math.round(s.bottom * c.height)} bottom, ${Math.round(s.left * c.width)} left`
  const keepOut = t.keepOut.map(
    (k) => `${k.label} at x ${Math.round(k.x * c.width)}, y ${Math.round(k.y * c.height)}`,
  )
  const lines = [
    `Wrote ${written.written.length} file${written.written.length === 1 ? '' : 's'} in work/image/${input.name}: ${written.written.join(', ')}.`,
    placed.lines.length ? `Assets: ${placed.lines.join(', ')}.` : undefined,
    `Canvas ${c.width}x${c.height} (${LAYOUT_HINT[t.layout]}); ${safe}.`,
    keepOut.length ? `Keep clear of: ${keepOut.join('; ')}.` : undefined,
    'Next: image_export.',
  ]
  return { status: 'ok', summary: lines.filter(Boolean).join('\n'), handles: [] }
}
