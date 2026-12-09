import type { ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import type { SafeArea } from '@shared/presets/schema'
import { overlayInsets, safeAreaCaption } from '../lib/preset-view'

/** "1080 / 1920" to 0.5625. */
const ratioOf = (aspectRatio: string): number => {
  const [w, h] = aspectRatio.split('/').map((n) => Number(n.trim()))
  return w && h ? w / h : 1
}

type FrameProps = {
  /** CSS aspect ratio of the picture, for example "1080 / 1920". */
  aspectRatio: string
  /** Undefined or off: the picture is shown as is. */
  safeArea?: SafeArea
  children: ReactNode
}

/**
 * Sizes a box exactly to the picture (so the overlay lines up even when the picture is limited by height) and,
 * when a safe area is given, draws its inset rectangle over it. Drawn by the UI only: nothing here reaches the
 * render or the export, so the exported file is never changed (spec 013).
 */
export function SafeAreaFrame({ aspectRatio, safeArea, children }: FrameProps) {
  const ratio = ratioOf(aspectRatio)
  return (
    <div
      style={{
        position: 'relative',
        aspectRatio: String(ratio),
        width: `min(100%, calc(70vh * ${ratio}))`,
        marginInline: 'auto',
      }}
    >
      {children}
      {safeArea && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            ...overlayInsets(safeArea),
            border: 'var(--border-width) dashed var(--color-accent)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  )
}

type ToggleProps = { safeArea: SafeArea; isOn: boolean; onToggle: (isOn: boolean) => void }

export function SafeAreaToggle({ safeArea, isOn, onToggle }: ToggleProps) {
  return (
    <Stack direction="horizontal" gap={2} align="center">
      <Switch label="Safe area" size="sm" value={isOn} onChange={onToggle} />
      {isOn && <Text type="supporting">{safeAreaCaption(safeArea)}</Text>}
    </Stack>
  )
}
