import { insetText } from '@shared/presets/text'
import type { DestinationPreset } from '@shared/presets/schema'

const UNIT = { slider: 'slide', pdf: 'page' } as const
const UNVERIFIED = 'app default, not confirmed by the platform'

/**
 * The "Destination" text block of the generation context (spec 013): sizes and limits come from the preset,
 * with what is documented and what is only an app default. The agent plans inside it; code enforces it.
 */
export function destinationBlock(p: DestinationPreset): string {
  const per = p.kind === 'slider' || p.kind === 'pdf' ? ` per ${UNIT[p.kind]}` : ''
  const unit = p.kind === 'slider' ? 'Slides' : 'Pages'
  const lines = [
    `Destination preset: ${p.label} (${p.ratio})`,
    `Canvas: ${p.canvas.width}x${p.canvas.height}${per}`,
    `Deliverable: ${p.formats.deliverable}`,
    ...(p.duration
      ? [
          `Length: at most ${p.duration.appMax} seconds` +
            (p.duration.maxStatus === 'unverified' ? ` (${UNVERIFIED})` : ' (app limit)'),
        ]
      : []),
    ...(p.count
      ? [
          `${unit}: at most ${p.count.appMax}` +
            (p.count.maxStatus === 'unverified' ? ` (${UNVERIFIED})` : ' (app limit)'),
        ]
      : []),
    ...(p.fps ? [`Frame rate: ${p.fps} fps`] : []),
    `Safe area: keep text and logos inside ${insetText(p.safeArea)}${p.safeArea.status === 'unverified' ? ` (${UNVERIFIED})` : ''}`,
    'Platform facts:',
    ...p.limits.map((l) =>
      l.status === 'documented'
        ? `- ${l.field}: ${l.value} (documented, ${l.source}, checked ${l.checkedAt})`
        : `- ${l.field}: ${l.value} (${UNVERIFIED})`,
    ),
    ...p.notes.map((n) => `Note: ${n}`),
  ]
  return lines.join('\n')
}
