import { parseHTML } from 'linkedom'
import type { Size } from '@shared/design-targets'
import type { VerifyFinding } from '@shared/verify'

const num = (v: string | null): number | undefined => {
  if (v === null || v.trim() === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

/**
 * Static timing checks on a HyperFrames composition (index.html), no browser:
 * - the root `[data-composition-id]` exists with data-duration > 0 and ≤ maxSeconds (`timing-bounds`);
 * - data-width/data-height equal the target canvas (`canvas-size`);
 * - every `.clip` has data-start ≥ 0 and data-start + data-duration ≤ the root duration (`clip-bounds`),
 *   `where` names the clip id or its first text.
 */
export function checkTiming(
  html: string,
  target: { canvas: Size; maxSeconds: number },
): VerifyFinding[] {
  const { document } = parseHTML(html)
  const root = document.querySelector('[data-composition-id]')
  if (!root) {
    return [
      {
        code: 'timing-bounds',
        severity: 'error',
        message: 'index.html has no composition root ([data-composition-id]).',
        fix: 'Wrap the scene in one element with data-composition-id, data-duration, data-width and data-height.',
      },
    ]
  }
  const out: VerifyFinding[] = []
  const duration = num(root.getAttribute('data-duration'))
  if (duration === undefined || duration <= 0 || duration > target.maxSeconds) {
    out.push({
      code: 'timing-bounds',
      severity: 'error',
      message: `The composition lasts ${duration ?? 'an unknown number of'} seconds; this target allows 0 to ${target.maxSeconds}.`,
      fix: `Set data-duration on the root to at most ${target.maxSeconds} and shorten the clips.`,
    })
  }
  const w = num(root.getAttribute('data-width'))
  const h = num(root.getAttribute('data-height'))
  if (w !== target.canvas.width || h !== target.canvas.height) {
    out.push({
      code: 'canvas-size',
      severity: 'error',
      message: `The canvas is ${w ?? '?'}×${h ?? '?'}; the target needs ${target.canvas.width}×${target.canvas.height}.`,
      fix: `Set data-width="${target.canvas.width}" and data-height="${target.canvas.height}" on the root and size the page to match.`,
    })
  }
  const end = duration ?? 0
  for (const clip of document.querySelectorAll('.clip')) {
    const start = num(clip.getAttribute('data-start')) ?? 0
    const length = num(clip.getAttribute('data-duration')) ?? 0
    if (start >= 0 && start + length <= end) continue
    const id = clip.getAttribute('id')
    const where = id ? `#${id}` : (clip.textContent ?? '').trim().slice(0, 40)
    out.push({
      code: 'clip-bounds',
      severity: 'error',
      message: `The clip ${where} runs from ${start} s to ${start + length} s, outside the 0 to ${end} s timeline.`,
      fix: 'Move or shorten the clip so it starts at 0 or later and ends before the composition ends.',
      where,
    })
  }
  return out
}
