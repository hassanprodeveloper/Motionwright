import { checkLimits } from '@shared/presets/limits'
import type { DestinationPreset } from '@shared/presets/schema'

type Declared = { width?: number; height?: number; duration?: number }

const attr = (tag: string, name: string): number | undefined => {
  const m = new RegExp(`\\b${name}\\s*=\\s*["']?([0-9.]+)`, 'i').exec(tag)
  return m ? Number(m[1]) : undefined
}

/** Size and length the composition's root element declares (Hyperframes `data-*` attributes). */
export function declaredOf(html: string): Declared {
  const tag = /<[a-z][^>]*\bdata-composition-id\s*=[^>]*>/i.exec(html)?.[0]
  if (!tag) return {}
  const found = {
    width: attr(tag, 'data-width'),
    height: attr(tag, 'data-height'),
    duration: attr(tag, 'data-duration'),
  }
  return Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined))
}

/**
 * Refuses a video composition that does not fit the generation's preset (spec 013): a different size, or longer
 * than the app builds. The text goes back to the agent as the render error (it counts as a fix attempt).
 */
export function gateComposition(preset: DestinationPreset, html: string): string | undefined {
  const d = declaredOf(html)
  const { width, height } = preset.canvas
  if (
    (d.width !== undefined && d.width !== width) ||
    (d.height !== undefined && d.height !== height)
  )
    return `The composition declares ${d.width ?? '?'}x${d.height ?? '?'} but ${preset.label} needs exactly ${width}x${height}. Set data-width="${width}" and data-height="${height}" on the root element and lay everything out at that size.`
  const over = checkLimits(preset, { durationSec: d.duration }).find((w) => w.level === 'error')
  return over
    ? `${over.message} Shorten the composition (data-duration) and render again.`
    : undefined
}
