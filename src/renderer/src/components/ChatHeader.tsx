import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { LayoutHeader } from '@astryxdesign/core/Layout'
import { DESTINATIONS } from '@shared/generation'
import type { Generation } from '@shared/generation'
import { helpNote } from '../lib/platform-view'
import { kindLabel } from '../lib/start-view'
import { CopyDesignButton } from './CopyDesignButton'
import { PageHeader } from './PageHeader'
import { ResearchSwitch } from './ResearchSwitch'

type Props = {
  generation: Generation | null
  generationId: string
  research: { app: boolean; generation: boolean; set: (on: boolean) => Promise<void> }
  isYoutubeHelpOn: boolean
  /** The newest version, when there is one; the button opens the artifact panel on it. */
  currentVersionId?: string
  onOpenVersions: () => void
  onBack: () => void
}

/** The chat page header: title and facts on the left, switches and buttons on the right. */
export function ChatHeader({
  generation,
  generationId,
  research,
  isYoutubeHelpOn,
  currentVersionId,
  onOpenVersions,
  onBack,
}: Props) {
  const destination = DESTINATIONS.find((d) => d.id === generation?.destination)
  const note = helpNote(generation?.destination, isYoutubeHelpOn)
  return (
    <LayoutHeader hasDivider>
      <PageHeader
        title={generation?.title ?? ''}
        meta={
          <>
            {generation && <Badge label={kindLabel(generation.kind)} />}
            {destination && <Badge label={destination.label} />}
            {note && <Badge label={note} />}
          </>
        }
        actions={
          <>
            <ResearchSwitch
              app={research.app}
              generation={research.generation}
              onChange={research.set}
            />
            <CopyDesignButton generationId={generationId} />
            {currentVersionId && (
              <Button label={`${currentVersionId} · Versions`} onClick={onOpenVersions} />
            )}
            <Button label="Back" variant="ghost" onClick={onBack} />
          </>
        }
      />
    </LayoutHeader>
  )
}
