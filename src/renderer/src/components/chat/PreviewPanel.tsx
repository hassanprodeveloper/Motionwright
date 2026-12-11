import type { ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import type { OutputDetail } from '@shared/assets/gallery'
import { previewHeaderView } from '../../lib/chat/preview-header'
import { OutputPreview } from '../gallery/OutputPreview'
import { PreviewPanelHeader } from './PreviewPanelHeader'

export type OpenPreview = { outputId: string; versionId: string; title: string; kind: string }

type Props = {
  open: OpenPreview
  detail: OutputDetail | null | undefined
  /** Switches the panel to another version (the header's version menu). */
  onSelectVersion: (versionId: string) => void
  onClose: () => void
}

/** AC-3, AC-4: the side panel beside the chat, showing one exact version of an output under its header. */
export function PreviewPanel({ open, detail, onSelectVersion, onClose }: Props): ReactNode {
  return (
    <aside
      aria-label="Preview"
      style={{
        flex: '0 0 auto',
        width: 'calc(var(--spacing-10) * 10)',
        overflowY: 'auto',
        borderInlineStart: '1px solid var(--color-border-primary)',
        paddingInlineStart: 'var(--spacing-4)',
      }}
    >
      <Stack gap={3}>
        <PreviewPanelHeader
          view={previewHeaderView(open, detail)}
          versionId={open.versionId}
          onSelectVersion={onSelectVersion}
          onClose={onClose}
        />
        <OutputPreview detail={detail} versionId={open.versionId} size="detail" />
      </Stack>
    </aside>
  )
}
