import { MAX_RASTER_BYTES } from '@shared/brand-session'
import type { Swatch } from '@shared/brand-session'
import { toSwatches } from './swatches'

export type PaletteResult =
  { ok: true; swatches: Swatch[]; width: number; height: number } | { ok: false; error: string }

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47]

/**
 * Adapter over node-vibrant 4.0.4 (MIT, pure JavaScript; run in Electron 45.6.1 on 2026-12-09).
 * Input is PNG bytes only: the renderer rasterises every logo first, because node-vibrant cannot read
 * svg or webp. Swapping the library touches only this file (ADR 0003).
 */
export async function paletteOf(png: Uint8Array): Promise<PaletteResult> {
  if (png.length > MAX_RASTER_BYTES) return { ok: false, error: 'The logo image is too large.' }
  if (png.length < 24 || !PNG_MAGIC.every((b, i) => png[i] === b))
    return { ok: false, error: 'The logo image could not be read.' }
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength)
  try {
    const { Vibrant } = await import('node-vibrant/node')
    const palette = await Vibrant.from(Buffer.from(png)).quality(1).getPalette()
    const raw = Object.values(palette).flatMap((s) =>
      s ? [{ hex: s.hex.toLowerCase(), population: s.population }] : [],
    )
    if (raw.length === 0) return { ok: false, error: 'No colours were found in the logo.' }
    return {
      ok: true,
      swatches: toSwatches(raw),
      width: view.getUint32(16),
      height: view.getUint32(20),
    }
  } catch {
    return { ok: false, error: 'The logo image could not be read.' }
  }
}
