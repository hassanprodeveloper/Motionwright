import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { FileInput } from '@astryxdesign/core/FileInput'
import { HStack } from '@astryxdesign/core/HStack'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { VStack } from '@astryxdesign/core/VStack'
import type { ElementKind } from '@shared/elements'
import type { ElementView } from '@shared/assets/library'
import { ELEMENT_KIND_LABEL } from '@shared/assets/library'
import { KIND_TABS, acceptFor, libraryTabs } from '../../lib/library/library-view'
import { ElementGrid } from './ElementGrid'
import { VoicesTab } from './voices/VoicesTab'

export type LibraryPageProps = {
  elements: readonly ElementView[]
  kind: ElementKind
  onKind: (kind: ElementKind) => void
  /** Opens the native dialog in main (`elements:import`). */
  onImport: (kind: ElementKind) => void
  /** Dropped files, as bytes (`elements:add`). */
  onDrop: (kind: ElementKind, files: { name: string; data: Uint8Array }[]) => void
  onRename: (id: string, name: string) => void
  onTags: (id: string, tags: string[]) => void
  /** Asks `elements:usage` first, then confirms with `deleteElementPrompt`. */
  onDelete: (id: string) => void
  /** Voice pack state for the Voices tab (from the kept voices module). */
  voicePack: { installed: boolean; onInstall: () => void }
}

const isKind = (value: string): value is ElementKind =>
  (KIND_TABS as readonly string[]).includes(value)

const EMPTY_NOUN: Record<ElementKind, string> = {
  image: 'images',
  logo: 'logos',
  font: 'fonts',
  voice: 'voices',
  music: 'music',
  video: 'videos',
}

const readFiles = async (
  picked: File | File[] | null,
): Promise<{ name: string; data: Uint8Array }[]> => {
  const files = picked === null ? [] : Array.isArray(picked) ? picked : [picked]
  return Promise.all(
    files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })),
  )
}

/**
 * The element library (PRD R7): `TabList` of `libraryTabs`, an import `Button` and drop zone, a `Grid` of
 * element cards with the name, `mentionHint`, `elementFacts` and tags; rename, tags and delete in a
 * `MoreMenu`. `EmptyState` per kind explains `@`. The Voices tab is `VoicesTab` (recordings, then the pack).
 */
export function LibraryPage(props: LibraryPageProps): ReactElement {
  const { kind } = props
  const shown = props.elements.filter((e) => e.kind === kind)
  const label = ELEMENT_KIND_LABEL[kind].toLowerCase()
  const grid = { onRename: props.onRename, onTags: props.onTags, onDelete: props.onDelete }
  return (
    <VStack gap={4} padding={4}>
      <TabList value={kind} onChange={(v) => isKind(v) && props.onKind(v)} hasDivider>
        {libraryTabs(props.elements).map((t) => (
          <Tab
            key={t.kind}
            value={t.kind}
            label={t.label}
            endContent={<Badge label={String(t.count)} />}
          />
        ))}
      </TabList>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <Button label={`Import ${label}`} variant="primary" onClick={() => props.onImport(kind)} />
        <FileInput
          label={`Drop ${EMPTY_NOUN[kind]} here`}
          isLabelHidden
          value={null}
          accept={acceptFor(kind)}
          isMultiple
          onChange={(picked) =>
            void readFiles(picked).then((files) => files.length && props.onDrop(kind, files))
          }
        />
      </HStack>
      {kind === 'voice' ? (
        <VoicesTab elements={props.elements} voicePack={props.voicePack} {...grid} />
      ) : shown.length === 0 ? (
        <EmptyState
          title={`No ${EMPTY_NOUN[kind]} yet`}
          description="Import one, then type @ in a chat to use it."
        />
      ) : (
        <ElementGrid elements={shown} {...grid} />
      )}
    </VStack>
  )
}
