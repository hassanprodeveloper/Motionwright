import type { Attachments } from '../lib/use-attachments'
import type { useChat } from '../lib/use-chat'
import { pendingQuestions } from '../lib/questions-view'
import { splitFontFiles } from '../lib/font-files'
import { useFileDrop } from '../lib/use-file-drop'
import type { BlockHandlers } from './blocks/BlockView'
import { QuestionsDock } from './blocks/QuestionsDock'
import { ChatComposerBar } from './ChatComposerBar'
import { ChatTranscript } from './ChatTranscript'

type Props = {
  id: string
  chat: ReturnType<typeof useChat>
  attach: Attachments
  draft: string
  onDraftChange: (value: string) => void
  contextParts: string[]
  currentVersionId?: string
  onTurnOffResearch: () => void
  onOpenArtifact?: (versionId: string) => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
  /** Absent in a brand kit session: there is no Reference media to pick from. */
  onOpenLibrary?: () => void
  /** What the empty conversation says; defaults to the generation wording. */
  empty?: { title: string; description: string }
  /** True in a brand kit session: no brief chip in the composer. */
  isBrandSession?: boolean
  /** Brand kit session only: the chosen logo and how to choose one. */
  logo?: BlockHandlers['logo']
  /** Brand kit session only: font files dropped, pasted or picked go here instead of becoming attachments. */
  onFontFiles?: (files: File[]) => void
}

/** The conversation and its composer; dropping files anywhere on it attaches them. */
export function ChatBody({ id, chat, attach, draft, onDraftChange, ...rest }: Props) {
  const { onFontFiles } = rest
  const drop = useFileDrop((files) => {
    const { fonts, others } = onFontFiles ? splitFontFiles(files) : { fonts: [], others: files }
    if (fonts.length) onFontFiles?.(fonts)
    if (others.length) void attach.addFiles(others, 'drop')
  })
  const asking = pendingQuestions(chat.blocks)
  return (
    <div
      {...drop.handlers}
      style={{
        height: '100%',
        outline: drop.isOver ? '2px dashed var(--color-border-focus)' : undefined,
        outlineOffset: 'calc(-1 * var(--spacing-2))',
      }}
    >
      <ChatTranscript
        id={id}
        chat={chat}
        currentVersionId={rest.currentVersionId}
        onTurnOffResearch={rest.onTurnOffResearch}
        onOpenArtifact={rest.onOpenArtifact}
        onNavigate={rest.onNavigate}
        empty={rest.empty}
        logo={rest.logo}
        composer={
          asking ? (
            <QuestionsDock
              key={asking.id}
              block={asking}
              onSubmit={(answers) =>
                void chat.send({ kind: 'questions', questionsId: asking.id, answers })
              }
            />
          ) : (
            <ChatComposerBar
              generationId={id}
              chat={chat}
              draft={draft}
              onDraftChange={onDraftChange}
              contextParts={rest.contextParts}
              attach={attach}
              onOpenLibrary={rest.onOpenLibrary}
              isBrandSession={rest.isBrandSession}
              onFontFiles={onFontFiles}
            />
          )
        }
      />
    </div>
  )
}
