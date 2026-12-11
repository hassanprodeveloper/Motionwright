import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { OutputDetail } from '@shared/assets/gallery'
import { previewOf } from '../../lib/gallery/preview-view'

export type OutputPreviewProps = {
  /** From `outputs:get` (W4's chat hook or the Gallery detail fetches it); undefined while loading. */
  detail: OutputDetail | null | undefined
  versionId: string
  /** Compact in a chat block, large in the Gallery detail. */
  size: 'block' | 'detail'
  onExport?: () => void
}

const MAX_HEIGHT = { block: 'calc(var(--spacing-10) * 8)', detail: '70vh' } as const

/**
 * One version of an output, for W4's `output` chat block and the Gallery detail: `<img>`, `<video controls>`
 * or `<audio controls>` from `previewOf`; a file card with Export; "Removed" for rolled-back versions;
 * `Skeleton` while loading. Media comes only from `app-media://` URLs (ADR 0016).
 */
export function OutputPreview(props: OutputPreviewProps): ReactElement {
  if (props.detail === undefined) return <Skeleton height={MAX_HEIGHT[props.size]} />
  const model = previewOf(props.detail, props.versionId)
  const media = {
    maxWidth: '100%',
    maxHeight: MAX_HEIGHT[props.size],
    borderRadius: 'var(--radius-md)',
  }
  switch (model.type) {
    case 'image':
      return <img src={model.url} alt={`${model.title} ${model.versionId}`} style={media} />
    case 'video':
      return <video src={model.url} controls preload="metadata" style={media} />
    case 'audio':
      return <audio src={model.url} controls preload="metadata" />
    case 'file':
      return (
        <VStack gap={2}>
          <Text>
            {model.title} {model.versionId} · {String(model.fileCount)}{' '}
            {model.fileCount === 1 ? 'file' : 'files'}
          </Text>
          {props.onExport ? (
            <Button label="Export" variant="secondary" onClick={props.onExport} />
          ) : null}
        </VStack>
      )
    case 'removed':
      return (
        <Text color="secondary">
          {model.title} {model.versionId} was removed. It may be in the trash.
        </Text>
      )
  }
}
