import { useState } from 'react'
import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import type { CollectionSummary } from '@shared/assets/collections'
import type { GalleryFilter, GalleryItem } from '@shared/assets/gallery'
import { OutputKind } from '@shared/outputs'
import type { OutputRef } from '@shared/outputs'
import { isFiltered, kindChips } from '../../lib/gallery/gallery-view'
import { GalleryCard } from './GalleryCard'
import { GalleryDialogs } from './GalleryDialogs'
import type { GalleryAction } from './GalleryDialogs'

export type GalleryPageProps = {
  items: readonly GalleryItem[]
  collections: readonly CollectionSummary[]
  filter: GalleryFilter
  onFilter: (filter: GalleryFilter) => void
  /** Opens the output detail (versions, rollback, pin to library). */
  onOpen: (ref: OutputRef) => void
  /** Jumps to the session that made it. */
  onOpenSession: (sessionId: string) => void
  onRename: (ref: OutputRef, title: string) => void
  onExport: (ref: OutputRef) => void
  onDelete: (ref: OutputRef) => void
  onAddToCollection: (ref: OutputRef, collectionId: string) => void
  /** The empty state's "Start a chat" (shown only when nothing is filtered). */
  onNewChat?: () => void
}

type Pending = { action: GalleryAction; item: GalleryItem } | undefined
const refOf = (i: GalleryItem): OutputRef => ({ sessionId: i.sessionId, outputId: i.outputId })
const ALL = '__all'

/**
 * Outputs across sessions (PRD R8): toolbar with search (`TextInput`), kind chips (`SegmentedControl`) and a
 * collection `Selector`; a `Grid` of `GalleryCard`s; `EmptyState` "No outputs yet" or "No outputs match".
 * Data comes from `outputs:list`; the page holds no fetching logic (a `use-gallery` hook does, Phase 1).
 */
export function GalleryPage(props: GalleryPageProps): ReactElement {
  const { filter, onFilter } = props
  const [pending, setPending] = useState<Pending>()
  const close = (): void => setPending(undefined)
  const collectionOptions = props.collections.map((c) => ({ value: c.id, label: c.name }))
  return (
    <VStack gap={4} padding={4}>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <TextInput
          label="Search outputs"
          isLabelHidden
          placeholder="Search by title or chat"
          value={filter.search ?? ''}
          onChange={(search) => onFilter({ ...filter, search })}
        />
        <SegmentedControl
          label="Kind"
          value={filter.kind ?? ALL}
          onChange={(v) => {
            const kind = OutputKind.safeParse(v)
            onFilter({ ...filter, kind: kind.success ? kind.data : undefined })
          }}
        >
          {kindChips(props.items).map((c) => (
            <SegmentedControlItem
              key={c.kind}
              value={c.kind === 'all' ? ALL : c.kind}
              label={`${c.label} ${String(c.count)}`}
            />
          ))}
        </SegmentedControl>
        <Selector
          label="Collection"
          isLabelHidden
          options={[{ value: ALL, label: 'All collections' }, ...collectionOptions]}
          value={filter.collectionId ?? ALL}
          onChange={(v) => onFilter({ ...filter, collectionId: v && v !== ALL ? v : undefined })}
        />
      </HStack>
      {props.items.length === 0 ? (
        <EmptyState
          title={isFiltered(filter) ? 'No outputs match' : 'No outputs yet'}
          description={
            isFiltered(filter)
              ? 'Try another search, kind or collection.'
              : 'Videos, images, logos and voiceovers from your chats show up here.'
          }
          actions={
            isFiltered(filter) ? (
              <Button label="Clear filters" onClick={() => onFilter({})} />
            ) : props.onNewChat ? (
              <Button label="Start a chat" variant="primary" onClick={props.onNewChat} />
            ) : undefined
          }
        />
      ) : (
        <Grid columns={{ minWidth: 220, repeat: 'fill' }} gap={3}>
          {props.items.map((item) => (
            <GalleryCard
              key={item.outputId}
              item={item}
              onOpen={() => props.onOpen(refOf(item))}
              onAction={(action) => {
                if (action === 'export') props.onExport(refOf(item))
                else if (action === 'session') props.onOpenSession(item.sessionId)
                else setPending({ action, item })
              }}
            />
          ))}
        </Grid>
      )}
      <GalleryDialogs
        pending={pending}
        collections={props.collections}
        onRename={(item, title) => props.onRename(refOf(item), title)}
        onDelete={(item) => props.onDelete(refOf(item))}
        onCollect={(item, id) => props.onAddToCollection(refOf(item), id)}
        onClose={close}
      />
    </VStack>
  )
}
