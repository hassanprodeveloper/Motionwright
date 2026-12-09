import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { mediaUrl } from '../../lib/build-view'
import { stripView } from '../../lib/slide-strip'

type Props = {
  generationId: string
  /** Preview images in order, relative to the generation folder. */
  files: readonly string[]
  media: 'slider' | 'pdf'
  /** Wraps the picture, so a frame (the safe-area overlay) can sit exactly over it. */
  frame: (picture: ReactNode) => ReactNode
}

/** One slide or PDF page at a time, with previous and next (spec 009). */
export function SlideStrip({ generationId, files, media, frame }: Props) {
  const [index, setIndex] = useState(0)
  const view = stripView(files, index, media)
  return (
    <Stack gap={2}>
      {frame(
        <img
          src={mediaUrl(generationId, view.file)}
          alt={view.label}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />,
      )}
      <Stack direction="horizontal" gap={2} align="center">
        <Button
          label="Previous"
          isDisabled={!view.canPrev}
          onClick={() => setIndex(view.index - 1)}
        />
        <Text type="supporting">{view.label}</Text>
        <Button label="Next" isDisabled={!view.canNext} onClick={() => setIndex(view.index + 1)} />
      </Stack>
    </Stack>
  )
}
