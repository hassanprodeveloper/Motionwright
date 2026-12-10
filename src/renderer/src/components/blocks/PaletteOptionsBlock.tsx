import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { CardShell } from './CardShell'

type Block = Extract<MessageBlock, { type: 'palette-options' }>

const strip = {
  display: 'flex',
  height: 'var(--spacing-10)',
  borderRadius: 'var(--radius-md)',
  overflow: 'hidden',
  border: '1px solid var(--color-border-default)',
} as const

/**
 * The palette checkpoint (spec 049): 1 to 3 palettes made and checked by code. The button sends only the palette
 * id; the app reads the colours from its own store (ADR 0001), and it sets the draft colours only.
 */
export function PaletteOptionsBlock({
  block,
  onUse,
}: {
  block: Block
  onUse: (paletteId: string) => void
}) {
  return (
    <CardShell eyebrow="Colour palettes" title="Pick a palette">
      <Grid columns={{ minWidth: 220 }} gap={3}>
        {block.palettes.map((p) => (
          <Stack key={p.id} gap={2}>
            <div style={strip}>
              {p.swatches.map((s) => (
                <span
                  key={s.role}
                  title={`${s.role} ${s.hex}`}
                  style={{ flex: s.role === 'primary' ? 2 : 1, background: s.hex }}
                />
              ))}
            </div>
            <Stack direction="horizontal" gap={2} vAlign="center">
              <Text type="label" weight="semibold">
                {p.name}
              </Text>
              {p.recommended && <Badge label="Recommended" variant="success" />}
            </Stack>
            <Text type="supporting">{p.reason}</Text>
            <Stack direction="horizontal" gap={1}>
              {p.badges.map((b) => (
                <Badge
                  key={b.label}
                  label={`${b.label} ${b.ratio}:1`}
                  variant={b.pass ? 'neutral' : 'warning'}
                />
              ))}
            </Stack>
            {p.warnings.map((w) => (
              <Stack key={w} direction="horizontal" gap={2} vAlign="center">
                <Badge label="Check" variant="warning" />
                <Text type="supporting">{w}</Text>
              </Stack>
            ))}
            {block.chosen === p.id ? (
              <Badge label="In your draft" variant="success" />
            ) : (
              <Button label="Use this palette" size="sm" onClick={() => onUse(p.id)} />
            )}
          </Stack>
        ))}
      </Grid>
    </CardShell>
  )
}
