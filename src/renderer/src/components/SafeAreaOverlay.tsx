import type { ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import type { SafeArea } from '@shared/presets/schema'
import { overlayInsets, safeAreaCaption } from '../lib/preset-view'

type Props = {
  safeArea: SafeArea
  isOn: boolean
  onToggle: (isOn: boolean) => void
  children: ReactNode
}

/**
 * A "Safe area" toggle and, when on, the inset rectangle drawn over the preview (spec 013). It is drawn by the UI only:
 * nothing here reaches the render or the export, so the exported file is never changed.
 */
export function SafeAreaOverlay({ safeArea, isOn, onToggle, children }: Props) {
  return (
    <Stack gap={2}>
      <div style={{ position: 'relative' }}>
        {children}
        {isOn && (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                ...overlayInsets(safeArea),
                border: 'var(--border-width) dashed var(--color-accent)',
              }}
            />
          </div>
        )}
      </div>
      <Stack direction="horizontal" gap={2} align="center">
        <Switch label="Safe area" size="sm" value={isOn} onChange={onToggle} />
        {isOn && <Text type="supporting">{safeAreaCaption(safeArea)}</Text>}
      </Stack>
    </Stack>
  )
}
