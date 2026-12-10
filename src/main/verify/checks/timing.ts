import type { Size } from '@shared/design-targets'
import type { VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'

/**
 * Static timing checks on a HyperFrames composition (index.html), no browser:
 * - the root `[data-composition-id]` exists with data-duration > 0 and ≤ maxSeconds (`timing-bounds`);
 * - data-width/data-height equal the target canvas (`canvas-size`);
 * - every `.clip` has data-start ≥ 0 and data-start + data-duration ≤ the root duration (`clip-bounds`),
 *   `where` names the clip id or its first text.
 */
export const checkTiming: (
  html: string,
  target: { canvas: Size; maxSeconds: number },
) => VerifyFinding[] = () => notImplemented('checkTiming')
