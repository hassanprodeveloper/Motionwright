import type { ReactNode } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props = {
  title: string
  subtitle?: string
  /** Badges and facts shown under the title. */
  meta?: ReactNode
  /** Buttons and switches; always on the right of the title. */
  actions?: ReactNode
}

/** The one page header: title (and subtitle) left, actions right. */
export function PageHeader({ title, subtitle, meta, actions }: Props) {
  return (
    <Stack direction="horizontal" gap={4} hAlign="between" vAlign="center" wrap="wrap">
      <Stack gap={1}>
        <Heading level={1}>{title}</Heading>
        {subtitle && <Text type="supporting">{subtitle}</Text>}
        {meta && (
          <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
            {meta}
          </Stack>
        )}
      </Stack>
      {actions && (
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          {actions}
        </Stack>
      )}
    </Stack>
  )
}
