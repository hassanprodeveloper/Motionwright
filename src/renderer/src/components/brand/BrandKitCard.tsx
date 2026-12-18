import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKitSummary } from '@shared/brand-kit'
import { kitCardView } from './brand-kit-view'
import { SwatchChip } from './SwatchChip'

export type BrandKitCardProps = {
  kit: BrandKitSummary
  onOpen: (id: string) => void
  onEditInChat: (id: string) => void
  /** Asks to delete the kit (the page confirms first); drafts can only be deleted here. */
  onDelete: (id: string) => void
  /** Opens the chat that makes a draft; drafts have no detail page yet. */
  onOpenChat?: (sessionId: string) => void
}

/**
 * One kit in the list (`Card`): name (`Heading`), colour strip from kitCardView().swatch (chips titled
 * with the hex), meta line (`Text` supporting), buttons "Open", "Edit in chat" and "Delete" (`Button`). A draft (spec 057) shows a Draft badge, "Open chat" and "Delete".
 */
export function BrandKitCard({
  kit,
  onOpen,
  onEditInChat,
  onDelete,
  onOpenChat,
}: BrandKitCardProps): ReactElement {
  const v = kitCardView(kit)
  return (
    <Card>
      <Stack gap={2}>
        <Stack direction="horizontal" gap={2} align="center">
          <Heading level={3}>{v.name}</Heading>
          {v.draft && <Badge label="Draft" variant="warning" />}
        </Stack>
        <Stack direction="horizontal" gap={1}>
          {v.swatch.map((s) => (
            <SwatchChip key={s.hex} hex={s.hex} label={s.label} />
          ))}
        </Stack>
        <Text type="supporting">{v.meta}</Text>
        {v.draft ? (
          <Stack direction="horizontal" gap={2}>
            <Button
              label="Open chat"
              isDisabled={!v.sessionId || !onOpenChat}
              onClick={() => v.sessionId && onOpenChat?.(v.sessionId)}
            />
            <Button label="Delete" variant="ghost" onClick={() => onDelete(v.id)} />
          </Stack>
        ) : (
          <Stack direction="horizontal" gap={2}>
            <Button label="Open" onClick={() => onOpen(v.id)} />
            <Button label="Edit in chat" variant="ghost" onClick={() => onEditInChat(v.id)} />
            <Button label="Delete" variant="ghost" onClick={() => onDelete(v.id)} />
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
