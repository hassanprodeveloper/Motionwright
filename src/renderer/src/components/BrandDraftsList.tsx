import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandSessionListItem } from '@shared/brand-session'

type Props = {
  drafts: readonly BrandSessionListItem[]
  onContinue: (id: string) => void
  onDiscard: (id: string) => void
}

/** "Drafts in progress": kits being made with the assistant, not yet saved. */
export function BrandDraftsList({ drafts, onContinue, onDiscard }: Props) {
  if (drafts.length === 0) return null
  return (
    <Stack gap={3}>
      <Heading level={3}>Drafts in progress</Heading>
      {drafts.map((d) => (
        <Card key={d.id}>
          <Stack direction="horizontal" gap={3} align="center">
            <Stack gap={1}>
              <Text>{d.name}</Text>
              <Text type="supporting">{`Last change ${new Date(d.updatedAt).toLocaleString()}`}</Text>
            </Stack>
            <Button label="Continue" size="sm" variant="primary" onClick={() => onContinue(d.id)} />
            <Button label="Discard" size="sm" variant="ghost" onClick={() => onDiscard(d.id)} />
          </Stack>
        </Card>
      ))}
    </Stack>
  )
}
