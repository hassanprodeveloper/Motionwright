import { useState } from 'react'
import { Divider } from '@astryxdesign/core/Divider'
import { List } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Version, VersionDetail as Detail } from '@shared/version'
import type { RefreshOutcome } from '@shared/voiceover'
import { previewBanner } from '../lib/gallery-view'
import { previewOf } from '../lib/version-media'
import { rollbackPrompt, selectedVersion, versionRows } from '../lib/versions-view'
import { ResultMedia } from './blocks/ResultMedia'
import { BriefSection } from './BriefSection'
import { PreviewBanner } from './PreviewBanner'
import { RefreshVoiceButton } from './RefreshVoiceButton'
import { RollbackDialog } from './RollbackDialog'
import { VersionDetail } from './VersionDetail'
import { VersionRow } from './VersionRow'
import { EmptyState } from './states/EmptyState'

export type ArtifactProps = {
  generationId: string
  versions: readonly Version[]
  aspectRatio: string
  onRollback: (to: string) => Promise<void>
  loadDetail: (versionId: string) => Promise<Detail>
  /** Speaks the narration again into a new version; absent for a generation that cannot do it. */
  onRefreshVoice?: () => Promise<RefreshOutcome>
  /** The version on show; the page owns it so the panel header can change it. Local when absent. */
  pickedId?: string
  onPick?: (versionId: string | undefined) => void
}

/**
 * What a generation has made, for the chat's side panel and its narrow-window drawer: the player
 * (the same `ResultMedia` as the Gallery detail), the versions, their settings and the design brief.
 */
export function ArtifactBody(props: ArtifactProps) {
  const { versions, generationId } = props
  const rows = versionRows(versions)
  const [local, setLocal] = useState<string | undefined>()
  const picked = props.onPick ? props.pickedId : local
  const setPicked = props.onPick ?? setLocal
  const [isAsking, setAsking] = useState(false)
  const selected = selectedVersion(versions, picked)
  const banner = selected ? previewBanner(versions, selected.id) : undefined
  const prompt = selected ? rollbackPrompt(versions, selected.id) : undefined
  return (
    <Stack gap={4}>
      {!selected && (
        <EmptyState
          title="Nothing made yet"
          description="The video and its versions appear here after the first draft."
          isCompact
        />
      )}
      {selected && (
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
            generationId={generationId}
            {...previewOf(selected)}
            title={`Version ${selected.id}`}
            aspectRatio={props.aspectRatio}
          />
        </Stack>
      )}
      {rows.length > 0 && (
        <Stack gap={1}>
          <Text type="label" weight="semibold">
            Versions
          </Text>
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
        </Stack>
      )}
      {props.onRefreshVoice && <RefreshVoiceButton run={props.onRefreshVoice} />}
      <BriefSection generationId={generationId} />
      {selected && (
        <>
          <Divider />
          <VersionDetail
            versionId={selected.id}
            stamp={`${selected.stage}${selected.outputFile ?? ''}`}
            load={props.loadDetail}
          />
        </>
      )}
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
    </Stack>
  )
}
