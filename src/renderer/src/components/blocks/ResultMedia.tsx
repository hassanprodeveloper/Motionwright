import type { Media } from '@shared/still'
import { mediaUrl } from '../../lib/build-view'
import { useState } from 'react'
import { useSafeArea } from '../../lib/use-safe-area'
import { SafeAreaOverlay } from '../SafeAreaOverlay'
import { SlideStrip } from './SlideStrip'

type Props = {
  generationId: string
  media: Media
  /** The video or image, or the first preview of a slider or PDF. Relative to the generation folder. */
  file: string
  /** Slides or PDF page previews, in order. */
  files?: readonly string[]
  title: string
  aspectRatio: string
}

/** The picture of a version: a video player, one image, or a strip of slides or PDF pages (spec 009). */
export function ResultMedia(props: Props) {
  const safeArea = useSafeArea(props.generationId)
  const [isOn, setOn] = useState(false)
  const picture = <Picture {...props} />
  return safeArea ? (
    <SafeAreaOverlay safeArea={safeArea} isOn={isOn} onToggle={setOn}>
      {picture}
    </SafeAreaOverlay>
  ) : (
    picture
  )
}

function Picture({ generationId, media, file, files, title, aspectRatio }: Props) {
  if (media === 'slider' || media === 'pdf')
    return (
      <SlideStrip
        key={file}
        generationId={generationId}
        files={files?.length ? files : [file]}
        media={media}
        aspectRatio={aspectRatio}
      />
    )
  if (media === 'image')
    return (
      <img
        src={mediaUrl(generationId, file)}
        alt={title}
        style={{ width: '100%', maxHeight: '70vh', aspectRatio, objectFit: 'contain' }}
      />
    )
  return (
    <video
      controls
      preload="metadata"
      src={mediaUrl(generationId, file)}
      aria-label={title}
      style={{ width: '100%', maxHeight: '70vh', aspectRatio }}
    />
  )
}
