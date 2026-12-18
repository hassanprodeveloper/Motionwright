import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props = { dos: string[]; donts: string[] }

function Column({ kind, items }: { kind: 'do' | 'dont'; items: string[] }): ReactElement {
  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={2} align="center">
          <Badge
            label={kind === 'do' ? 'Do' : "Don't"}
            variant={kind === 'do' ? 'success' : 'error'}
          />
          <Text type="supporting">{items.length} rules</Text>
        </Stack>
        {items.map((item) => (
          <Text key={item} as="p">
            {item}
          </Text>
        ))}
      </Stack>
    </Card>
  )
}

/** Do and Don't as two cards side by side; a side with no rules is left out. */
export function KitRules({ dos, donts }: Props): ReactElement {
  return (
    <Grid columns={{ minWidth: 320 }} gap={3}>
      {dos.length ? <Column kind="do" items={dos} /> : <></>}
      {donts.length ? <Column kind="dont" items={donts} /> : <></>}
    </Grid>
  )
}
