import { useEffect, useState } from 'react'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { canvasOf } from '@shared/canvas'
import type { LibraryName } from '@shared/library'
import type { Generation } from '@shared/generation'
import { invoke } from '../lib/ipc'
import { pickedMessage } from '../lib/library-view'
import { kindLabel } from '../lib/start-view'
import { useAttachments } from '../lib/use-attachments'
import { useChat } from '../lib/use-chat'
import { useContextParts } from '../lib/use-context-parts'
import { useGenerationResearch } from '../lib/use-research'
import { useYoutubeHelp } from '../lib/use-platform'
import { useVersions } from '../lib/use-versions'
import { versionRows, versionsKey } from '../lib/versions-view'
import { ArtifactPanel } from './ArtifactPanel'
import { ChatBody } from './ChatBody'
import { ChatHeader } from './ChatHeader'
import { LibrarySheet } from './LibrarySheet'
import { MediaPickerSheet } from './MediaPickerSheet'
import { VersionDrawer } from './VersionDrawer'

type Props = {
  id: string
  onBack: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

/** Below this width the preview is a slide-over, not a panel beside the chat. */
const WIDE = '(min-width: 1180px)'

export function ChatPage({ id, onBack, onNavigate }: Props) {
  const chat = useChat(id)
  const attach = useAttachments(id)
  const [generation, setGeneration] = useState<Generation | null>(null)
  const [draft, setDraft] = useState('')
  const [isDrawerOpen, setDrawerOpen] = useState(false)
  const [pickedId, setPickedId] = useState<string | undefined>()
  const [wantsPanel, setWantsPanel] = useState<boolean | undefined>()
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

  // Open beside the chat on a wide window (closed by default on a narrow one, where it is a drawer).
  const isWide = useMediaQuery(WIDE)
  const isPanelOpen = isWide && (wantsPanel ?? true)
  const canvas = (generation && canvasOf(generation.destination)) || { width: 1920, height: 1080 }
  const artifact = {
    generationId: id,
    versions: versions.versions,
    aspectRatio: `${canvas.width} / ${canvas.height}`,
    pickedId,
    onPick: setPickedId,
    onRollback: versions.rollback,
    loadDetail: versions.detail,
    onRefreshVoice:
      generation?.kind === 'video' ? () => invoke('voiceover:refresh', { id }) : undefined,
  }
  // The artifact card in the chat opens the preview on its version.
  const openArtifact = (versionId: string) => {
    setPickedId(versionId === currentId ? undefined : versionId)
    if (isWide) setWantsPanel(true)
    else setDrawerOpen(true)
  }
  const toggleVersions = () => (isWide ? setWantsPanel(!isPanelOpen) : setDrawerOpen(true))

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
            onOpenVersions={toggleVersions}
            onBack={onBack}
          />
        }
        content={
          <LayoutContent role="main" padding={0} isScrollable={false}>
            <Stack direction="horizontal" height="100%">
              <StackItem size="fill" style={{ minWidth: 0 }}>
                <ChatBody
                  id={id}
                  chat={chat}
                  attach={attach}
                  draft={draft}
                  onDraftChange={setDraft}
                  contextParts={contextParts}
                  currentVersionId={currentId}
                  onTurnOffResearch={() => void research.set(false)}
                  onOpenArtifact={openArtifact}
                  onNavigate={(t) => (t === 'brand-kit' ? onNavigate(t) : setSheet(t))}
                  onOpenLibrary={() => setPickerOpen(true)}
                />
              </StackItem>
              {isPanelOpen && (
                <ArtifactPanel
                  {...artifact}
                  title={generation?.title ?? 'Preview'}
                  kind={generation ? kindLabel(generation.kind) : 'Video'}
                  onClose={() => setWantsPanel(false)}
                />
              )}
            </Stack>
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
      <VersionDrawer {...artifact} isOpen={isDrawerOpen} onOpenChange={setDrawerOpen} />
    </>
  )
}
