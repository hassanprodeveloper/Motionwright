import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { MessageBlock } from '@shared/blocks'
import { mediaOf } from '@shared/still'
import { resultView } from '../../lib/build-view'
import { ChecksSummary } from './ChecksSummary'
import { ResultMedia } from './ResultMedia'

type Props = {
  block: Extract<MessageBlock, { type: 'result' }>
  generationId: string
  currentVersionId?: string
  onDecide: (decision: 'approved' | 'changes-requested', note?: string) => void
}

export function ResultBlock({ block, generationId, currentVersionId, onDecide }: Props) {
  const view = resultView(block, currentVersionId)
  const [note, setNote] = useState('')
  const [isAsking, setAsking] = useState(false)
  return (
    <Card>
      <Stack gap={3}>
        <Text weight="medium">{view.title}</Text>
        {!view.isRemoved && (
          <ResultMedia
            generationId={generationId}
            media={mediaOf(block)}
            file={block.file}
            files={block.files}
            title={view.title}
            aspectRatio={view.aspectRatio}
          />
        )}
        {view.note && <Text type="supporting">{view.note}</Text>}
        {block.checks && !view.isRemoved && <ChecksSummary checks={block.checks} />}
        {(view.needsDecision || view.canRequestChanges) &&
          (isAsking ? (
            <Stack gap={2}>
              <TextArea label="What should change?" value={note} onChange={setNote} />
              <Button
                label="Send"
                variant="primary"
                onClick={() => onDecide('changes-requested', note)}
              />
            </Stack>
          ) : (
            <Stack direction="horizontal" gap={2}>
              {view.needsDecision && (
                <Button label="Approve" variant="primary" onClick={() => onDecide('approved')} />
              )}
              <Button label="Request changes" onClick={() => setAsking(true)} />
            </Stack>
          ))}
      </Stack>
    </Card>
  )
}
