import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { MessageBlock } from '@shared/blocks'
import { mediaOf } from '@shared/still'
import { resultView } from '../../lib/build-view'
import { decisionLabel } from '../../lib/chat-view'
import { CardShell } from './CardShell'
import { ChecksSummary } from './ChecksSummary'
import { ResultMedia } from './ResultMedia'

type Props = {
  block: Extract<MessageBlock, { type: 'result' }>
  generationId: string
  currentVersionId?: string
  onDecide: (decision: 'approved' | 'changes-requested', note?: string) => void
}

/** A finished draft or final: the preview, what the guards found, and Approve inline. */
export function ResultBlock({ block, generationId, currentVersionId, onDecide }: Props) {
  const view = resultView(block, currentVersionId)
  const [note, setNote] = useState('')
  const [isAsking, setAsking] = useState(false)
  const canAct = view.needsDecision || view.canRequestChanges
  const status = view.isRemoved
    ? { label: 'Rolled back', variant: 'neutral' as const }
    : block.decision
      ? {
          label: decisionLabel(block.decision),
          variant: block.decision === 'approved' ? ('success' as const) : ('warning' as const),
        }
      : { label: 'Ready to review', variant: 'info' as const }
  return (
    <CardShell
      eyebrow={block.stage === 'draft' ? 'Draft' : 'Final'}
      title={view.title}
      status={status}
      actions={
        canAct ? (
          isAsking ? (
            <>
              <Button
                label="Send changes"
                variant="primary"
                isDisabled={!note.trim()}
                onClick={() => onDecide('changes-requested', note)}
              />
              <Button label="Cancel" variant="ghost" onClick={() => setAsking(false)} />
            </>
          ) : (
            <>
              {view.needsDecision && (
                <Button label="Approve" variant="primary" onClick={() => onDecide('approved')} />
              )}
              <Button label="Request changes" onClick={() => setAsking(true)} />
            </>
          )
        ) : undefined
      }
    >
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
      {isAsking && canAct && (
        <TextArea label="What should change?" value={note} onChange={setNote} />
      )}
    </CardShell>
  )
}
