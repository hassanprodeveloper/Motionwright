import { useState } from 'react'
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
  aspectRatio: string
}

/** One slide or PDF page at a time, with previous and next (spec 009). */
export function SlideStrip({ generationId, files, media, aspectRatio }: Props) {
  const [index, setIndex] = useState(0)
  const view = stripView(files, index, media)
  return (
    <Stack gap={2}>
      <img
        src={mediaUrl(generationId, view.file)}
        alt={view.label}
        style={{ width: '100%', maxHeight: '70vh', aspectRatio, objectFit: 'contain' }}
      />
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
