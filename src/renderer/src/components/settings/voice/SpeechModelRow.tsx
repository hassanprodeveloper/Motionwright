// Adapted from Orca src/renderer/src/components/settings/voice/VoiceSpeechModelRow.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { speechModelDescription } from '../../../lib/voice-settings/speech-model-descriptions'
import {
  isSpeechModelDownloading,
  speechModelQualityText,
  type SpeechModelRowData,
} from '../../../lib/voice-settings/speech-model-rows'
import { TrashGlyph } from '../../shell/glyphs'

export const SPEECH_MODEL_GRID = 'minmax(0, 1fr) 8rem 4.5rem 2rem 7rem'

type Props = {
  row: SpeechModelRowData
  active: boolean
  deleting: boolean
  onUse: (modelId: string) => void
  onDownload: (modelId: string) => void
  onCancel: (modelId: string) => void
  onDelete: (modelId: string) => void
  onSetUpCloud: (modelId: string) => void
}

function subline(row: SpeechModelRowData): string | undefined {
  const { manifest, state, quality } = row
  const totalMb = Math.round((manifest.sizeBytes ?? 0) / 1_000_000)
  const progress = state?.progress ?? 0
  if (quality === null) return 'No longer offered. Delete it to free up space.'
  if (state?.status === 'extracting') return 'Extracting...'
  if (isSpeechModelDownloading(state)) {
    return `Downloading, ${Math.round(progress * totalMb)} of ${totalMb} MB (${Math.round(progress * 100)}%)`
  }
  if (state?.status === 'error' && state.error) return state.error
  return speechModelDescription(manifest)
}

/** One model: label and description, quality, size, and the action that fits its state. */
export function SpeechModelRow({ row, ...actions }: Props): ReactNode {
  const { manifest, state, quality } = row
  const { active, deleting } = actions
  const isCloud = manifest.provider !== 'local'
  const retired = quality === null
  const ready = state?.status === 'ready'
  const downloading = isSpeechModelDownloading(state)
  const totalMb = Math.round((manifest.sizeBytes ?? 0) / 1_000_000)
  const select = ready && !active && !retired ? () => actions.onUse(manifest.id) : undefined

  let action: ReactNode
  if (retired) {
    action = (
      <Button
        label="Delete"
        size="sm"
        isDisabled={deleting}
        onClick={() => actions.onDelete(manifest.id)}
      />
    )
  } else if (downloading) {
    action = <Button label="Cancel" size="sm" onClick={() => actions.onCancel(manifest.id)} />
  } else if (ready && active) {
    action = (
      <Text type="supporting" color="secondary">
        ✓ In use
      </Text>
    )
  } else if (ready) {
    action = <Button label="Use" size="sm" onClick={() => actions.onUse(manifest.id)} />
  } else if (isCloud) {
    action = (
      <Button
        label={manifest.provider === 'openai' ? 'Add API key' : 'Set up'}
        size="sm"
        onClick={() => actions.onSetUpCloud(manifest.id)}
      />
    )
  } else {
    action = <Button label="Download" size="sm" onClick={() => actions.onDownload(manifest.id)} />
  }
  const deletable = !isCloud && !retired && !downloading && ready

  return (
    <div
      role="listitem"
      data-current={active ? 'true' : undefined}
      tabIndex={select ? 0 : undefined}
      onClick={select}
      onKeyDown={(e) => select && e.key === 'Enter' && select()}
      style={{
        display: 'grid',
        gridTemplateColumns: SPEECH_MODEL_GRID,
        alignItems: 'center',
        columnGap: 'var(--spacing-3)',
        padding: 'var(--spacing-2-5, var(--spacing-3)) var(--spacing-4)',
        cursor: select ? 'pointer' : undefined,
        background: active
          ? 'var(--color-surface-selected, var(--color-border-subtle))'
          : undefined,
        opacity: quality?.kind === 'unsupported' ? 0.6 : undefined,
      }}
    >
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Text type="label">{manifest.label}</Text>
        <Text type="supporting" color="secondary">
          {subline(row)}
        </Text>
      </div>
      <Text type="supporting">{quality ? speechModelQualityText(quality) : ''}</Text>
      <Text type="supporting" color="secondary">
        {isCloud || retired ? '' : `${totalMb} MB`}
      </Text>
      <div onClick={(e) => e.stopPropagation()}>
        {deletable && (
          <Button
            label={`Delete ${manifest.label}`}
            size="sm"
            variant="ghost"
            isIconOnly
            isDisabled={deleting}
            icon={<TrashGlyph width={16} height={16} />}
            onClick={() => actions.onDelete(manifest.id)}
          />
        )}
      </div>
      <div
        style={{ display: 'flex', justifyContent: 'flex-end' }}
        onClick={(e) => e.stopPropagation()}
      >
        {action}
      </div>
    </div>
  )
}
