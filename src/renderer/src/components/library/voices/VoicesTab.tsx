import type { ReactElement } from 'react'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/VStack'
import type { ElementView } from '@shared/assets/library'
import { voiceSections } from '../../../lib/library/library-view'
import { useOwnVoices } from '../../../lib/use-own-voices'
import { useVoices } from '../../../lib/use-voices'
import { OwnVoicesSection } from '../../OwnVoicesSection'
import { VoicePackCard } from '../../VoicePackCard'
import type { ElementGridProps } from '../ElementGrid'
import { ElementGrid } from '../ElementGrid'
import { missingPackView } from './pack-install-view'

export type VoicesTabProps = Omit<ElementGridProps, 'elements'> & {
  elements: readonly ElementView[]
  voicePack: { installed: boolean; onInstall: () => void }
}

/**
 * The Library's Voices tab (AC-52): "Your recordings" (renamable, deletable), then "Voice pack" (read-only,
 * play and `@Name` only). When the pack is not installed, the kept `VoicePackCard` (imported where Phase 0
 * keeps it) offers the download.
 */
/** "My voices": the user's own voices, added from a file or recorded in the app (spec 058). */
function MyVoices(): ReactElement {
  return <OwnVoicesSection voices={useOwnVoices(useVoices())} />
}

export function VoicesTab(props: VoicesTabProps): ReactElement {
  const { recordings, pack, showPackInstall } = voiceSections(
    props.elements,
    props.voicePack.installed,
  )
  const grid = { onRename: props.onRename, onTags: props.onTags, onDelete: props.onDelete }
  return (
    <VStack gap={4}>
      <Heading level={2}>Your recordings</Heading>
      {recordings.length ? (
        <ElementGrid elements={recordings} {...grid} />
      ) : (
        <EmptyState
          title="No recordings yet"
          description="Import one, then type @ in a chat to use it."
          isCompact
        />
      )}
      <MyVoices />
      <Heading level={2}>Voice pack</Heading>
      {showPackInstall ? (
        <VoicePackCard
          view={missingPackView()}
          onAction={(id) => id === 'download' && props.voicePack.onInstall()}
        />
      ) : (
        <ElementGrid elements={pack} {...grid} />
      )}
    </VStack>
  )
}
