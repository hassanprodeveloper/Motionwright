import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { List } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { canvasOf } from '@shared/canvas'
import type { GalleryItem } from '@shared/gallery'
import { DESTINATIONS } from '@shared/generation'
import { mediaUrl } from '../lib/build-view'
import { previewBanner } from '../lib/gallery-view'
import { kindLabel } from '../lib/start-view'
import { useVersions } from '../lib/use-versions'
import { playableFile, rollbackPrompt, versionRows } from '../lib/versions-view'
import { GalleryActions } from './GalleryActions'
import { PreviewBanner } from './PreviewBanner'
import { RollbackDialog } from './RollbackDialog'
import { VersionDetail } from './VersionDetail'
import { VersionRow } from './VersionRow'

type Props = {
  item: GalleryItem
  onBack: () => void
  onContinue: () => void
  /** Called after something changed the generation (a roll back), so the grid can reload. */
  onChanged: () => void
  onRename: (title: string) => Promise<void>
  onExport: (versionId?: string) => Promise<boolean>
  onDelete: () => Promise<void>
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
}: Props) {
  const versions = useVersions(item.id, `${item.currentVersionId}${item.stage}`)
  const rows = versionRows(versions.versions)
  const [picked, setPicked] = useState<string | undefined>()
  const [isAsking, setAsking] = useState(false)
  const selected = versions.versions.find((v) => v.id === picked) ?? versions.versions[0]
  const banner = selected ? previewBanner(versions.versions, selected.id) : undefined
  const prompt = selected ? rollbackPrompt(versions.versions, selected.id) : undefined
  const canvas = canvasOf(item.destination) ?? { width: 1920, height: 1080 }
  const destination = DESTINATIONS.find((d) => d.id === item.destination)?.label

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={2}>
        <Button label="Back" variant="ghost" size="sm" onClick={onBack} />
        <Heading level={2}>{item.title}</Heading>
        <Badge label={kindLabel(item.kind)} />
        {destination && <Badge label={destination} />}
        <Button label="Continue in chat" variant="primary" onClick={onContinue} />
      </Stack>
      <GalleryActions
        item={item}
        versionId={selected?.id}
        onRename={onRename}
        onExport={onExport}
        onDelete={onDelete}
      />
      {!selected && <Text type="supporting">No video yet. Continue in chat to make one.</Text>}
      {selected && (
        <Stack gap={3}>
          {banner && (
            <PreviewBanner
              text={banner.text}
              onBackToCurrent={() => setPicked(undefined)}
              onRollBack={() => setAsking(true)}
            />
          )}
          <video
            key={selected.id}
            controls
            preload="metadata"
            src={mediaUrl(item.id, playableFile(selected))}
            aria-label={`Version ${selected.id}`}
            style={{
              width: '100%',
              maxHeight: '60vh',
              aspectRatio: `${canvas.width} / ${canvas.height}`,
            }}
          />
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
          <Divider />
          <VersionDetail
            versionId={selected.id}
            stamp={`${selected.stage}${selected.outputFile ?? ''}`}
            load={versions.detail}
          />
        </Stack>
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
