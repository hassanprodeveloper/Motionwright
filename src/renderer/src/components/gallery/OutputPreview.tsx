import type { ReactElement } from 'react'
import type { OutputDetail } from '@shared/assets/gallery'
import { pending } from '@shared/assets/pending'

export type OutputPreviewProps = {
  /** From `outputs:get` (W4's chat hook or the Gallery detail fetches it); undefined while loading. */
  detail: OutputDetail | null | undefined
  versionId: string
  /** Compact in a chat block, large in the Gallery detail. */
  size: 'block' | 'detail'
  onExport?: () => void
}

/**
 * One version of an output, for W4's `output` chat block and the Gallery detail: `<img>`, `<video controls>`
 * or `<audio controls>` from `previewOf`; a file card with Export; "Removed" for rolled-back versions;
 * `Skeleton` while loading. Media comes only from `app-media://` URLs (ADR 0016).
 */
export function OutputPreview(props: OutputPreviewProps): ReactElement {
  return pending('OutputPreview', props)
}
