import { Collapsible } from '@astryxdesign/core/Collapsible'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Checks } from '@shared/checks'
import { checksView } from '../../lib/checks-view'

/** What the design guards did before this draft was rendered: a line, with the notes behind it. */
export function ChecksSummary({ checks }: { checks: Checks }) {
  const view = checksView(checks)
  const line = <Text type="supporting">{view.label}</Text>
  if (!view.messages.length) return line
  return (
    <Collapsible trigger={line} defaultIsOpen={false}>
      <Stack gap={1}>
        {view.messages.map((m) => (
          <Text key={m} type="supporting">
            {m}
          </Text>
        ))}
      </Stack>
    </Collapsible>
  )
}
