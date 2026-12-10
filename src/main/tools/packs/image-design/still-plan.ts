import type { DesignTarget } from '@shared/design-targets'
import { notImplemented } from '../../../harness/not-implemented'

/** What an export will make, decided before any browser starts. Ported from `src/main/still/plan.ts`. */
export type StillPlan =
  { ok: true; sources: string[]; pages: number } | { ok: false; error: string }

/** Pages of a PDF post: one `<section class="page">` each. */
export const countPages: (html: string) => number = () => notImplemented('countPages')

/**
 * single → index.html (missing: error naming image_write); slides → slides/NN.html, two digits, in order,
 * no gaps, ≤ maxPages, stray names refused; pages → index.html with 1..maxPages sections.
 */
export const planStill: (target: DesignTarget, workRoot: string) => Promise<StillPlan> = () =>
  notImplemented('planStill')
