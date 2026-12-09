import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { StillEvent } from '@shared/still'
import { planStill } from './plan'
import type { StillExporter } from './port'

/** A 1x1 transparent PNG, so previews open in a browser. */
export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
)

export type FakeStillMode = 'normal' | 'failing' | 'hanging'

/** Scripted exporter for tests and demos. It follows the same file layout as the real one. */
export function createFakeStillExporter(mode: FakeStillMode = 'normal'): StillExporter {
  return {
    async *export(request): AsyncIterable<StillEvent> {
      const fail = (error: string): StillEvent => ({ type: 'error', error })
      if (request.signal.aborted) return yield fail('Cancelled')
      const plan = await planStill(request.kind, request.compositionDir, request.maxCount)
      if (!plan.ok) return yield fail(plan.error)
      if (mode === 'failing') return yield fail('The browser could not draw the page.')
      if (mode === 'hanging' && !request.signal.aborted)
        await new Promise<void>((resolve) =>
          request.signal.addEventListener('abort', () => resolve(), { once: true }),
        )
      if (request.signal.aborted) return yield fail('Cancelled')
      await mkdir(request.outDir, { recursive: true })
      const names = previewNames(request.kind, plan.sources.length, plan.pages)
      for (const [i, name] of names.entries()) {
        yield { type: 'progress', index: i + 1, total: names.length }
        await writeFile(join(request.outDir, name), TINY_PNG)
      }
      if (request.kind === 'pdf') await writeFile(join(request.outDir, 'output.pdf'), '%PDF-fake')
      const output =
        request.kind === 'pdf' ? 'output.pdf' : request.kind === 'image' ? 'output.png' : names[0]!
      yield { type: 'done', files: names, output }
    },
  }
}

const two = (n: number): string => String(n).padStart(2, '0')

/** The preview file names an export makes, in order. */
export function previewNames(kind: 'image' | 'slider' | 'pdf', slides: number, pages: number) {
  if (kind === 'image') return ['output.png']
  if (kind === 'slider') return Array.from({ length: slides }, (_, i) => `slide-${two(i + 1)}.png`)
  return Array.from({ length: pages }, (_, i) => `page-${two(i + 1)}.png`)
}
