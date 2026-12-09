import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { List } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import type { Version, VersionDetail as Detail } from '@shared/version'
import { mediaUrl } from '../lib/build-view'
import { playableFile, rollbackPrompt, versionRows } from '../lib/versions-view'
import type { RefreshOutcome } from '@shared/voiceover'
import { RefreshVoiceButton } from './RefreshVoiceButton'
import { RollbackDialog } from './RollbackDialog'
import { VersionDetail } from './VersionDetail'
import { VersionRow } from './VersionRow'
import { EmptyState } from './states/EmptyState'

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  generationId: string
  versions: readonly Version[]
  aspectRatio: string
  onRollback: (to: string) => Promise<void>
  loadDetail: (versionId: string) => Promise<Detail>
  /** Speaks the narration again into a new version; absent for a generation that cannot do it. */
  onRefreshVoice?: () => Promise<RefreshOutcome>
}

/** Every version of the generation: play any of them, see its settings and files, roll back to an older one. */
export function VersionDrawer(props: Props) {
  const { versions, generationId } = props
  const rows = versionRows(versions)
  const [picked, setPicked] = useState<string | undefined>()
  const [isAsking, setAsking] = useState(false)
  const selected =
    versions.find((v) => v.id === picked) ?? versions.find((v) => v.id === rows[0]?.id)
  const row = rows.find((r) => r.id === selected?.id)
  const prompt = selected ? rollbackPrompt(versions, selected.id) : undefined

  return (
    <Drawer isOpen={props.isOpen} onOpenChange={props.onOpenChange} label="Versions" width="32rem">
      <DrawerHeader title="Versions" onOpenChange={props.onOpenChange} hasDivider />
      <Stack gap={4}>
        {selected && row && (
          <Stack gap={2}>
            <video
              key={selected.id}
              controls
              preload="metadata"
              src={mediaUrl(generationId, playableFile(selected))}
              aria-label={`Version ${selected.id}`}
              style={{ width: '100%', maxHeight: '50vh', aspectRatio: props.aspectRatio }}
            />
            <Stack direction="horizontal" gap={2}>
              <Badge
                label={row.isCurrent ? 'Current' : 'Preview only'}
                variant={row.isCurrent ? 'green' : 'neutral'}
              />
              {prompt && (
                <Button label={`Roll back to ${selected.id}`} onClick={() => setAsking(true)} />
              )}
            </Stack>
          </Stack>
        )}
        {rows.length === 0 && (
          <EmptyState
            title="No versions yet"
            description="Versions appear here after the first video is made."
            isCompact
          />
        )}
        <List hasDividers>
          {rows.map((r) => (
            <VersionRow
              key={r.id}
              row={r}
              isSelected={r.id === selected?.id}
              onSelect={() => setPicked(r.id)}
            />
          ))}
        </List>
        {props.onRefreshVoice && <RefreshVoiceButton run={props.onRefreshVoice} />}
        <Divider />
        {selected && (
          <VersionDetail
            versionId={selected.id}
            stamp={`${selected.stage}${selected.outputFile ?? ''}`}
            load={props.loadDetail}
          />
        )}
      </Stack>
      <RollbackDialog
        prompt={isAsking ? prompt : undefined}
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          if (!selected) return
          await props.onRollback(selected.id)
          setAsking(false)
          setPicked(undefined)
        }}
      />
    </Drawer>
  )
}
