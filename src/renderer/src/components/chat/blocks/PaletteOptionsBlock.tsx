import { useContext, useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'
import { ChatSessionContext } from '../../../lib/chat/session-context'
import { invoke } from '../../../lib/ipc'

type Props = { block: Extract<ChatBlock, { type: 'palette-options' }> }

const strip = {
  display: 'flex',
  height: 'var(--spacing-10)',
  borderRadius: 'var(--radius-md)',
  overflow: 'hidden',
  border: '1px solid var(--color-border-default)',
} as const

/**
 * The palette checkpoint (spec 057): 1 to 3 palettes made and checked by code. The button sends only the palette
 * id (`brand:usePalette`); main reads the colours from the chat's own options (ADR 0001).
 */
export function PaletteOptionsBlock({ block }: Props): ReactNode {
  const sessionId = useContext(ChatSessionContext)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | undefined>()
  const use = (paletteId: string): void => {
    if (!sessionId) return
    setBusy(true)
    void invoke('brand:usePalette', { sessionId, paletteId })
      .then((r) => setMessage(r.message))
      .catch((e: unknown) => setMessage(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false))
  }
  return (
    <Card>
      <Stack gap={3}>
        <Text weight="semibold">Colour palettes</Text>
        <Grid columns={{ minWidth: 220, repeat: 'fill' }} gap={3}>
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
              <Stack direction="horizontal" gap={2} align="center">
                <Text weight="semibold">{p.name}</Text>
                {p.recommended && <Badge label="Recommended" variant="success" />}
              </Stack>
              <Text type="supporting">{p.reason}</Text>
              <Stack direction="horizontal" gap={1}>
                {p.badges.map((b) => (
                  <Badge
                    key={b.label}
                    label={`${b.label} ${String(b.ratio)}:1`}
                    variant={b.pass ? 'neutral' : 'warning'}
                  />
                ))}
              </Stack>
              {p.warnings.map((w) => (
                <Stack key={w} direction="horizontal" gap={2} align="center">
                  <Badge label="Check" variant="warning" />
                  <Text type="supporting">{w}</Text>
                </Stack>
              ))}
              {block.appliedId === p.id ? (
                <Badge label="In your kit" variant="success" />
              ) : (
                <Button
                  label="Use this palette"
                  size="sm"
                  isDisabled={busy || !sessionId}
                  onClick={() => use(p.id)}
                />
              )}
            </Stack>
          ))}
        </Grid>
        {message && <Text type="supporting">{message}</Text>}
      </Stack>
    </Card>
  )
}
