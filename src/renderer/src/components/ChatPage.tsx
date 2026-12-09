import { useEffect, useState } from 'react'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { canvasOf } from '@shared/canvas'
import type { LibraryName } from '@shared/library'
import type { Generation } from '@shared/generation'
import { invoke } from '../lib/ipc'
import { pickedMessage } from '../lib/library-view'
import { useAttachments } from '../lib/use-attachments'
import { useChat } from '../lib/use-chat'
import { useFileDrop } from '../lib/use-file-drop'
import { useContextParts } from '../lib/use-context-parts'
import { useGenerationResearch } from '../lib/use-research'
import { useVersions } from '../lib/use-versions'
import { versionRows, versionsKey } from '../lib/versions-view'
import { ChatHeader } from './ChatHeader'
import { ChatComposerBar } from './ChatComposerBar'
import { ChatTranscript } from './ChatTranscript'
import { LibrarySheet } from './LibrarySheet'
import { MediaPickerSheet } from './MediaPickerSheet'
import { useYoutubeHelp } from '../lib/use-platform'
import { VersionDrawer } from './VersionDrawer'

type Props = {
  id: string
  onBack: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

export function ChatPage({ id, onBack, onNavigate }: Props) {
  const chat = useChat(id)
  const attach = useAttachments(id)
  const drop = useFileDrop((files) => void attach.addFiles(files, 'drop'))
  const [generation, setGeneration] = useState<Generation | null>(null)
  const [draft, setDraft] = useState('')
  const [isDrawerOpen, setDrawerOpen] = useState(false)
  const [sheet, setSheet] = useState<LibraryName | undefined>()
  const [isPickerOpen, setPickerOpen] = useState(false)
  const research = useGenerationResearch(id)
  const youtubeHelp = useYoutubeHelp()
  const versions = useVersions(id, versionsKey(chat.blocks))
  const currentId = versionRows(versions.versions)[0]?.id
  const contextParts = useContextParts(
    id,
    generation,
    research.app && research.generation,
    currentId,
  )
  useEffect(() => {
    void invoke('generations:get', { id }).then(setGeneration)
  }, [id])

  const canvas = (generation && canvasOf(generation.destination)) || { width: 1920, height: 1080 }

  return (
    <>
      <Layout
        height="fill"
        header={
          <ChatHeader
            generation={generation}
            generationId={id}
            research={research}
            isYoutubeHelpOn={youtubeHelp.isOn}
            currentVersionId={currentId}
            onOpenVersions={() => setDrawerOpen(true)}
            onBack={onBack}
          />
        }
        content={
          <LayoutContent role="main" padding={0} isScrollable={false}>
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
                currentVersionId={currentId}
                onTurnOffResearch={() => void research.set(false)}
                onNavigate={(target) =>
                  target === 'brand-kit' ? onNavigate(target) : setSheet(target)
                }
                composer={
                  <ChatComposerBar
                    generationId={id}
                    chat={chat}
                    draft={draft}
                    onDraftChange={setDraft}
                    contextParts={contextParts}
                    attach={attach}
                    onOpenLibrary={() => setPickerOpen(true)}
                  />
                }
              />
            </div>
          </LayoutContent>
        }
      />
      <MediaPickerSheet
        isOpen={isPickerOpen}
        onClose={() => setPickerOpen(false)}
        already={attach.count}
        onPick={(ids) => void attach.addFromLibrary(ids)}
      />
      <LibrarySheet
        library={sheet}
        onClose={() => setSheet(undefined)}
        onAdded={(library, entry) =>
          void chat.send({ kind: 'text', text: pickedMessage(library, entry.name) })
        }
      />
      <VersionDrawer
        isOpen={isDrawerOpen}
        onOpenChange={setDrawerOpen}
        generationId={id}
        versions={versions.versions}
        aspectRatio={`${canvas.width} / ${canvas.height}`}
        onRollback={versions.rollback}
        loadDetail={versions.detail}
        onRefreshVoice={
          generation?.kind === 'video' ? () => invoke('voiceover:refresh', { id }) : undefined
        }
      />
    </>
  )
}
