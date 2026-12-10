import type { KeepOut, SafeInsets } from '@shared/design-targets'
import type { Layout, VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'

/**
 * Text and logo boxes must lie inside the safe insets and outside every keep-out region of the target
 * (`safe-area`, error; the message names the side or the region, e.g. "video length badge").
 * Boxes with role `image` or `box` (backgrounds, photos, shapes) may bleed to the edges.
 */
export const checkSafeArea: (
  layout: Layout,
  area: { safe: SafeInsets; keepOut: readonly KeepOut[] },
) => VerifyFinding[] = () => notImplemented('checkSafeArea')
