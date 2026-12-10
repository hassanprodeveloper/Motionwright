import { TARGETS, TargetId, targetOf } from '@shared/design-targets'

/**
 * Destinations come from W5's single registry `@shared/design-targets` (review round 1, B1/B2): ids, canvas,
 * safe area, limits, `verified`. Studio keeps only platform rules (`platform-rules-data.ts`), keyed by `TargetId`.
 */
export { TARGETS, TargetId, targetOf }
export type { Target } from '@shared/design-targets'

/** Tall canvases get shorter caption lines. */
export const isPortrait = (id: TargetId): boolean => {
  const t = targetOf(id)
  return t.canvas.height > t.canvas.width
}
