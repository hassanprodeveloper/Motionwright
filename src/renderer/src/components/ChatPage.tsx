import { useEffect, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { canvasOf } from '@shared/canvas'
import type { LibraryName } from '@shared/library'
import { DESTINATIONS } from '@shared/generation'
import type { Generation } from '@shared/generation'
import { looksLikeBrief } from '../lib/brief-view'
import { invoke } from '../lib/ipc'
import { pickedMessage } from '../lib/library-view'
import { kindLabel } from '../lib/start-view'
import { useChat } from '../lib/use-chat'
import { useGenerationResearch } from '../lib/use-research'
import { useVersions } from '../lib/use-versions'
import { versionRows, versionsKey } from '../lib/versions-view'
import { ApplyBriefChip } from './ApplyBriefChip'
import { BlockView } from './blocks/BlockView'
import { CopyDesignButton } from './CopyDesignButton'
import { LibrarySheet } from './LibrarySheet'
import { helpNote } from '../lib/platform-view'
import { useYoutubeHelp } from '../lib/use-platform'
import { ResearchSwitch } from './ResearchSwitch'
import { VersionDrawer } from './VersionDrawer'
import { PageHeader } from './PageHeader'
import { GeneratingState } from './states/GeneratingState'
import { EmptyState } from './states/EmptyState'
import { ErrorState } from './states/ErrorState'
import { LoadingState } from './states/LoadingState'

type Props = {
  id: string
  onBack: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

export function ChatPage({ id, onBack, onNavigate }: Props) {
  const chat = useChat(id)
  const [generation, setGeneration] = useState<Generation | null>(null)
  const [draft, setDraft] = useState('')
  const [isDrawerOpen, setDrawerOpen] = useState(false)
  const [sheet, setSheet] = useState<LibraryName | undefined>()
  const research = useGenerationResearch(id)
  const youtubeHelp = useYoutubeHelp()
  const versions = useVersions(id, versionsKey(chat.blocks))
  const currentId = versionRows(versions.versions)[0]?.id
  useEffect(() => {
    void invoke('generations:get', { id }).then(setGeneration)
  }, [id])

  const submit = () => {
    const text = draft.trim()
    if (!text) return
    setDraft('')
    void chat.send({ kind: 'text', text })
  }
  const destination = DESTINATIONS.find((d) => d.id === generation?.destination)
  const canvas = (generation && canvasOf(generation.destination)) || { width: 1920, height: 1080 }

  return (
    <Stack gap={4}>
      <PageHeader
        title={generation?.title ?? ''}
        meta={
          <>
            {generation && <Badge label={kindLabel(generation.kind)} />}
            {destination && <Badge label={destination.label} />}
            {helpNote(generation?.destination, youtubeHelp.isOn) && (
              <Badge label={helpNote(generation?.destination, youtubeHelp.isOn) ?? ''} />
            )}
          </>
        }
        actions={
          <>
            <ResearchSwitch
              app={research.app}
              generation={research.generation}
              onChange={research.set}
            />
            <CopyDesignButton generationId={id} />
            {currentId && (
              <Button label={`${currentId} · Versions`} onClick={() => setDrawerOpen(true)} />
            )}
            <Button label="Back" variant="ghost" onClick={onBack} />
          </>
        }
      />
      <Stack gap={3}>
        {chat.openError && (
          <ErrorState
            title="Could not open this chat"
            message={chat.openError}
            onRetry={() => void chat.reopen()}
          />
        )}
        {!chat.isOpened && !chat.openError && <LoadingState rows={3} />}
        {chat.isOpened && chat.blocks.length === 0 && chat.status !== 'thinking' && (
          <EmptyState
            title="Describe what you want to make"
            description="Write a message below. Claude will plan it with you, then build it."
            isCompact
          />
        )}
        {chat.blocks.map((b) => (
          <BlockView
            key={b.id}
            block={b}
            generationId={id}
            currentVersionId={currentId}
            send={(m) => void chat.send(m)}
            retry={chat.retry}
            cancelRender={chat.cancelRender}
            retryRender={chat.retryRender}
            onTurnOffResearch={() => void research.set(false)}
            onNavigate={(target) =>
              target === 'brand-kit' ? onNavigate(target) : setSheet(target)
            }
          />
        ))}
        {chat.status === 'thinking' && (
          <GeneratingState label="Claude is working on it…" detail="You can cancel at any time." />
        )}
      </Stack>
      <Stack gap={2}>
        <TextArea label="Message" value={draft} onChange={setDraft} rows={2} />
        {looksLikeBrief(draft) && (
          <ApplyBriefChip
            generationId={id}
            draft={draft}
            isBusy={chat.status === 'thinking'}
            onApplied={(message) => {
              setDraft('')
              void chat.send({ kind: 'text', text: message })
            }}
          />
        )}
        <Stack direction="horizontal" gap={2}>
          <Button
            label="Send"
            variant="primary"
            isDisabled={chat.status === 'thinking' || !draft.trim()}
            onClick={submit}
          />
          {chat.status === 'thinking' && <Button label="Cancel" onClick={chat.cancel} />}
        </Stack>
      </Stack>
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
      />
    </Stack>
  )
}
