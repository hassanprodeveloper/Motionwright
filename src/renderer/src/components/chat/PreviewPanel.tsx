import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { OutputDetail } from '@shared/assets/gallery'
import { OutputPreview } from '../gallery/OutputPreview'

export type OpenPreview = { outputId: string; versionId: string; title: string }

type Props = {
  open: OpenPreview
  detail: OutputDetail | null | undefined
  /** Switches the panel to another version (the header's version menu, task T4). */
  onSelectVersion?: (versionId: string) => void
  onClose: () => void
}

/** AC-3: the side panel beside the chat, showing one exact version of an output. */
export function PreviewPanel({ open, detail, onClose }: Props): ReactNode {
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
        <Stack direction="horizontal" justify="between" vAlign="center">
          <Text weight="semibold">{open.title}</Text>
          <Button label="Close" variant="ghost" size="sm" onClick={onClose} />
        </Stack>
        <OutputPreview detail={detail} versionId={open.versionId} size="detail" />
      </Stack>
    </aside>
  )
}
