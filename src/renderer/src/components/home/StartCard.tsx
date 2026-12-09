import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Kind } from '@shared/generation'
import { startTiles } from '../../lib/home-view'

/** "Start something new": one tile per kind; each opens the start dialog on that group. */
export function StartCard({ onStart }: { onStart: (kind: Kind) => void }) {
  return (
    <Card>
      <Stack gap={3}>
        <Heading level={2}>Start something new</Heading>
        <Grid columns={{ minWidth: 200, repeat: 'fill' }} gap={3}>
          {startTiles().map((t) => (
            <Card key={t.kind} variant="muted">
              <Stack gap={2} align="start">
                <Text weight="bold">{t.title}</Text>
                <Text type="supporting" size="sm">
                  {t.detail}
                </Text>
                <Button label="Start" onClick={() => onStart(t.kind)} />
              </Stack>
            </Card>
          ))}
        </Grid>
      </Stack>
    </Card>
  )
}
