import type { ReactElement } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FontView } from './brand-kit-view'

type Props = { heading: FontView; body: FontView }

function Specimen({ role, font, sample }: { role: string; font: FontView; sample: string }) {
  return (
    <Card>
      <Stack gap={2}>
        <Text type="supporting">{role}</Text>
        <div style={{ fontFamily: `"${font.family}", sans-serif`, fontSize: 'var(--spacing-12)' }}>
          Aa
        </div>
        <div style={{ fontFamily: `"${font.family}", sans-serif` }}>
          <Text as="p">{sample}</Text>
        </div>
        <Text weight="semibold">{font.family}</Text>
        <Text type="supporting">Weights {font.weights}</Text>
      </Stack>
    </Card>
  )
}

/** Heading and body font side by side, each shown as a large "Aa" and a sample line in its own family. */
export function KitFontSpecimens({ heading, body }: Props): ReactElement {
  return (
    <Grid columns={{ minWidth: 280 }} gap={3}>
      <Specimen role="Heading" font={heading} sample="Make something worth watching" />
      <Specimen role="Body" font={body} sample="The quick brown fox jumps over the lazy dog." />
    </Grid>
  )
}
