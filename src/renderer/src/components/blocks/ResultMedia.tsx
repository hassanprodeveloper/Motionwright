import type { MessageBlock } from '@shared/blocks'
import { mediaOf } from '@shared/still'
import { mediaUrl } from '../../lib/build-view'
import { SlideStrip } from './SlideStrip'

type Props = {
  block: Extract<MessageBlock, { type: 'result' }>
  generationId: string
  title: string
  aspectRatio: string
}

/** The picture of a result: a video player, one image, or a strip of slides or PDF pages (spec 009). */
export function ResultMedia({ block, generationId, title, aspectRatio }: Props) {
  const media = mediaOf(block)
  if (media === 'slider' || media === 'pdf')
    return (
      <SlideStrip
        generationId={generationId}
        files={block.files?.length ? block.files : [block.file]}
        media={media}
        aspectRatio={aspectRatio}
      />
    )
  if (media === 'image')
    return (
      <img
        src={mediaUrl(generationId, block.file)}
        alt={title}
        style={{ width: '100%', maxHeight: '70vh', aspectRatio, objectFit: 'contain' }}
      />
    )
  return (
    <video
      controls
      preload="metadata"
      src={mediaUrl(generationId, block.file)}
      aria-label={title}
      style={{ width: '100%', maxHeight: '70vh', aspectRatio }}
    />
  )
}
