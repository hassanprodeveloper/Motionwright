import type { ReactElement } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { SwatchView } from './brand-kit-view'

type Props = { palette: (SwatchView & { role: string })[] }

/** A label such as "Primary · Quantum Violet" splits into the role and the brand's own name. */
const split = (label: string): [string, string | null] => {
  const [role = label, ...rest] = label.split(' · ')
  return [role, rest.length ? rest.join(' · ') : null]
}

/** The palette as swatch cards: a big colour block, then role, name and hex (the colour is the kit's data, set inline). */
export function KitPaletteGrid({ palette }: Props): ReactElement {
  return (
    <Grid columns={{ minWidth: 168 }} gap={3}>
      {palette.map((c) => {
        const [role, name] = split(c.label)
        return (
          <Card key={c.role} padding={0}>
            <div
              role="img"
              aria-label={c.label}
              style={{ background: c.hex, height: 'calc(var(--spacing-12) * 1.5)' }}
            />
            <Stack gap={0.5} padding={3}>
              <Text weight="semibold">{role}</Text>
              {name ? <Text type="supporting">{name}</Text> : <></>}
              <Text type="code">{c.hex}</Text>
            </Stack>
          </Card>
        )
      })}
    </Grid>
  )
}
