import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { CardShell } from './CardShell'

type Block = Extract<MessageBlock, { type: 'logo-concepts' }>
export type LogoPick = { chosen?: string; onPick: (candidateId: string) => void }

const SIZES = [64, 32, 16] as const
const box = (px: number) => ({ width: px, height: px, objectFit: 'contain' as const })

/**
 * The concept checkpoint (spec 048): each concept large, at the true small sizes (64, 32, 16 px), in one colour
 * and on a dark ground, so the user judges it the way it will be used. The user picks; Claude cannot.
 */
export function LogoConceptsBlock({ block, pick }: { block: Block; pick?: LogoPick }) {
  return (
    <CardShell eyebrow="Logo concepts" title="Pick a direction">
      <Grid columns={{ minWidth: 220 }} gap={3}>
        {block.concepts.map((c) => (
          <Stack key={c.candidateId} gap={2}>
            <img src={c.previewUrl} alt={c.label} style={box(160)} />
            <Stack direction="horizontal" gap={2} vAlign="end">
              {SIZES.map((px) => (
                <img key={px} src={c.previewUrl} alt="" style={box(px)} />
              ))}
              <img
                src={c.previewUrl}
                alt=""
                style={{ ...box(32), filter: 'brightness(0)' }}
                title="One colour"
              />
              <span
                style={{ background: '#111', padding: 4, display: 'inline-flex', lineHeight: 0 }}
                title="On dark"
              >
                <img
                  src={c.previewUrl}
                  alt=""
                  style={{ ...box(32), filter: 'invert(1) grayscale(1)' }}
                />
              </span>
            </Stack>
            <Stack direction="horizontal" gap={2} vAlign="center">
              <Text type="label" weight="semibold">
                {c.label}
              </Text>
              {block.recommended === c.label && <Badge label="Recommended" variant="success" />}
            </Stack>
            <Text type="supporting">{c.idea}</Text>
            {pick &&
              (pick.chosen === c.candidateId ? (
                <Badge label="Chosen" variant="success" />
              ) : (
                <Button label="Use as logo" size="sm" onClick={() => pick.onPick(c.candidateId)} />
              ))}
          </Stack>
        ))}
      </Grid>
    </CardShell>
  )
}
