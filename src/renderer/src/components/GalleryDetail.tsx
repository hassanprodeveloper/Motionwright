import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Button } from '@astryxdesign/core/Button'
import { List } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { canvasOf } from '@shared/canvas'
import type { GalleryItem } from '@shared/gallery'
import { previewBanner } from '../lib/gallery-view'
import { useDetailFacts } from '../lib/use-detail-facts'
import { useVersions } from '../lib/use-versions'
import { previewOf } from '../lib/version-media'
import { rollbackPrompt, versionRows } from '../lib/versions-view'
import { ResultMedia } from './blocks/ResultMedia'
import { CopyDesignButton } from './CopyDesignButton'
import { GalleryActions } from './GalleryActions'
import { PreviewBanner } from './PreviewBanner'
import { RollbackDialog } from './RollbackDialog'
import { DetailRail } from './DetailRail'
import { VersionRow } from './VersionRow'
import { PageHeader } from './PageHeader'

type Props = {
  item: GalleryItem
  onBack: () => void
  onContinue: () => void
  /** Called after something changed the generation (a roll back), so the grid can reload. */
  onChanged: () => void
  onRename: (title: string) => Promise<void>
  onExport: (versionId?: string) => Promise<boolean>
  onDelete: () => Promise<void>
  /** Opens the move-to-collection dialog; the button is hidden without it. */
  onMove?: () => void
}

/** One generation: its current video, older versions (preview only), settings and Continue in chat. */
export function GalleryDetail({
  item,
  onBack,
  onContinue,
  onChanged,
  onRename,
  onExport,
  onDelete,
  onMove,
}: Props) {
  const versions = useVersions(item.id, `${item.currentVersionId}${item.stage}`)
  const rows = versionRows(versions.versions)
  const [picked, setPicked] = useState<string | undefined>()
  const [isAsking, setAsking] = useState(false)
  const selected = versions.versions.find((v) => v.id === picked) ?? versions.versions[0]
  const banner = selected ? previewBanner(versions.versions, selected.id) : undefined
  const prompt = selected ? rollbackPrompt(versions.versions, selected.id) : undefined
  const canvas = canvasOf(item.destination)
  const isStacked = useMediaQuery('(max-width: 1024px)')
  const facts = useDetailFacts(item, selected, versions.detail)

  return (
    <Stack gap={4}>
      <PageHeader
        title={item.title}
        meta={
          <>
            {item.stage === 'draft' && <Badge label="Draft" variant="warning" />}
            {item.collectionName && <Badge label={`In ${item.collectionName}`} />}
          </>
        }
        actions={
          <>
            <Button label="Back" variant="ghost" onClick={onBack} />
            {onMove && <Button label="Move to collection" onClick={onMove} />}
            <CopyDesignButton generationId={item.id} />
            <GalleryActions
              item={item}
              versionId={selected?.id}
              onRename={onRename}
              onExport={onExport}
              onDelete={onDelete}
            />
            <Button label="Continue in chat" variant="primary" onClick={onContinue} />
          </>
        }
      />
      {!selected && <Text type="supporting">Nothing made yet. Continue in chat to make one.</Text>}
      {selected && (
        <div
          style={{
            display: 'grid',
            gap: 'var(--spacing-6)',
            alignItems: 'start',
            gridTemplateColumns: isStacked ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 20rem',
          }}
        >
          <Stack gap={3}>
            {banner && (
              <PreviewBanner
                text={banner.text}
                onBackToCurrent={() => setPicked(undefined)}
                onRollBack={() => setAsking(true)}
              />
            )}
            <ResultMedia
              key={selected.id}
              generationId={item.id}
              {...previewOf(selected)}
              title={`Version ${selected.id}`}
              aspectRatio={`${canvas.width} / ${canvas.height}`}
            />
            <Text weight="medium">Versions</Text>
            <List hasDividers>
              {rows.map((r) => (
                <VersionRow
                  key={r.id}
                  row={r}
                  isSelected={r.id === selected.id}
                  onSelect={() => setPicked(r.id)}
                />
              ))}
            </List>
          </Stack>
          <DetailRail
            facts={facts}
            versionId={selected.id}
            stamp={`${selected.stage}${selected.outputFile ?? ''}`}
            load={versions.detail}
          />
        </div>
      )}
      <RollbackDialog
        prompt={isAsking ? prompt : undefined}
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          if (!selected) return
          await versions.rollback(selected.id)
          setAsking(false)
          setPicked(undefined)
          onChanged()
        }}
      />
    </Stack>
  )
}
