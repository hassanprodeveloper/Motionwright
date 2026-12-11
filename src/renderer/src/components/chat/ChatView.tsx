import { useState, type CSSProperties, type ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import type { OutputDetail } from '@shared/assets/gallery'
import type { Element } from '@shared/elements'
import { buildTextMessage, type ComposerDraft } from '../../lib/chat/composer'
import type { ChatViewState } from '../../lib/chat/events'
import type { BlockRenderers } from './ChatBlockView'
import { ChatComposer } from './ChatComposer'
import { ChatTranscript } from './ChatTranscript'
import { PreviewPanel, type OpenPreview } from './PreviewPanel'
import { QueuedMessages } from './QueuedMessages'
import { QuestionsSheet } from './questions/QuestionsSheet'
import { openQuestions } from '../../lib/chat/questions-sheet'

export type ChatActions = {
  onSend: (message: UserMessage, mode: SendMode) => void
  onCancel: () => void
  onCancelQueued: (queuedId: string) => void
  onRetry: () => void
  /** Cancels a "waiting to carry on" notice (spec 054). */
  onCancelWait?: (token: string) => void
}

type Props = ChatActions & {
  state: ChatViewState
  draft: ComposerDraft
  onDraftChange: (draft: ComposerDraft) => void
  /** Library elements for @-mentions in the composer (W7 MentionPicker inside ChatComposer). */
  elements: readonly Element[]
  /** `outputs:get` results by outputId for output blocks. */
  outputs?: Readonly<Record<string, OutputDetail | null | undefined>>
} & BlockRenderers

/** The chat column's width cap, so long lines stay readable on wide windows. */
const COLUMN: CSSProperties = { width: '100%', maxWidth: '48rem', marginInline: 'auto' }

export const EMPTY_DRAFT: ComposerDraft = { text: '', mentions: [], attachmentIds: [] }

/** AC-40: ChatTranscript, QueuedMessages and ChatComposer (or the QuestionsSheet while the agent asks) in a centered column; an artifact card opens the PreviewPanel beside them. */
export function ChatView(props: Props): ReactNode {
  const { state, draft, onDraftChange } = props
  const [preview, setPreview] = useState<OpenPreview | null>(null)
  const [hiddenSheet, setHiddenSheet] = useState<string | null>(null)
  const asking = openQuestions(state.blocks)
  const showSheet = asking !== undefined && hiddenSheet !== asking.id
  const send = (mode: SendMode): void => {
    const built = buildTextMessage(draft)
    if (!built.ok) return
    onDraftChange(EMPTY_DRAFT)
    props.onSend(built.message, mode)
  }
  return (
    <div style={{ display: 'flex', gap: 'var(--spacing-4)', height: '100%', minHeight: 0 }}>
      <div style={{ flex: '1 1 0', minWidth: 0 }}>
        <Stack gap={3} height="100%">
          <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
            <div style={COLUMN}>
              <ChatTranscript
                blocks={state.blocks}
                isRunning={state.isRunning}
                outputs={props.outputs}
                renderJob={props.renderJob}
                renderOutput={props.renderOutput}
                onSend={props.onSend}
                onRetry={props.onRetry}
                onCancelWait={props.onCancelWait}
                onOpenQuestions={asking && !showSheet ? () => setHiddenSheet(null) : undefined}
                onOpenOutput={(b) =>
                  setPreview({
                    outputId: b.outputId,
                    versionId: b.versionId,
                    title: b.title,
                    kind: b.kind,
                  })
                }
              />
            </div>
          </div>
          <div style={COLUMN}>
            <Stack gap={3}>
              <QueuedMessages queue={state.queue} onCancel={props.onCancelQueued} />
              {showSheet ? (
                <QuestionsSheet
                  key={asking.id}
                  block={asking}
                  onSubmit={(answers) =>
                    props.onSend({ kind: 'questions', questionsId: asking.id, answers }, 'queue')
                  }
                  onDismiss={() => setHiddenSheet(asking.id)}
                />
              ) : (
                <ChatComposer
                  draft={draft}
                  isRunning={state.isRunning}
                  onDraftChange={onDraftChange}
                  onSend={send}
                  onStop={props.onCancel}
                  elements={props.elements}
                />
              )}
            </Stack>
          </div>
        </Stack>
      </div>
      {preview && (
        <PreviewPanel
          open={preview}
          detail={props.outputs?.[preview.outputId]}
          onSelectVersion={(versionId) => setPreview({ ...preview, versionId })}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  )
}
