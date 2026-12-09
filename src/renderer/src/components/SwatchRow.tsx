import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ColorRole, Swatch } from '@shared/brand-session'
import { colorFields } from '../lib/brand-view'

type Props = {
  swatches: readonly Swatch[]
  onAssign: (role: ColorRole, hex: string) => void
}

/** Colours read from the logo: pick a colour, then a role. Nothing is assigned until the user clicks. */
export function SwatchRow({ swatches, onAssign }: Props) {
  if (swatches.length === 0) return null
  return (
    <Stack gap={2}>
      <Text type="supporting">Colours from your logo. Choose one to use it as:</Text>
      {swatches.map((s) => (
        <Stack key={s.hex} direction="horizontal" gap={2} align="center">
          <span
            aria-hidden="true"
            style={{
              width: 'var(--spacing-6)',
              height: 'var(--spacing-6)',
              background: s.hex,
              borderRadius: 'var(--radius-element)',
              border: 'var(--border-width) solid var(--color-border)',
            }}
          />
          <Text>{`${s.hex} · ${String(Math.round(s.share * 100))}%`}</Text>
          {colorFields.map((f) => (
            <Button
              key={f.key}
              label={f.label.replace(' colour', '')}
              size="sm"
              variant="ghost"
              onClick={() => onAssign(f.key, s.hex)}
            />
          ))}
        </Stack>
      ))}
    </Stack>
  )
}
