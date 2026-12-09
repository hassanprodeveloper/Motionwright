import { useState } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import type { Media } from '@shared/still'
import { mediaUrl } from '../../lib/build-view'
import { useSafeArea } from '../../lib/use-safe-area'
import { SafeAreaFrame, SafeAreaToggle } from '../SafeAreaOverlay'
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

const fill = { width: '100%', height: '100%', objectFit: 'contain' } as const

/** The picture of a version: a video player, one image, or a strip of slides or PDF pages (spec 009). */
export function ResultMedia({ generationId, media, file, files, title, aspectRatio }: Props) {
  const safeArea = useSafeArea(generationId)
  const [isOn, setOn] = useState(false)
  const frame = (picture: React.ReactNode) => (
    <SafeAreaFrame aspectRatio={aspectRatio} safeArea={isOn ? safeArea : undefined}>
      {picture}
    </SafeAreaFrame>
  )
  const body =
    media === 'slider' || media === 'pdf' ? (
      <SlideStrip
        key={file}
        generationId={generationId}
        files={files?.length ? files : [file]}
        media={media}
        frame={frame}
      />
    ) : media === 'image' ? (
      frame(<img src={mediaUrl(generationId, file)} alt={title} style={fill} />)
    ) : (
      frame(
        <video
          controls
          preload="metadata"
          src={mediaUrl(generationId, file)}
          aria-label={title}
          style={fill}
        />,
      )
    )
  return (
    <Stack gap={2}>
      {body}
      {safeArea && <SafeAreaToggle safeArea={safeArea} isOn={isOn} onToggle={setOn} />}
    </Stack>
  )
}
