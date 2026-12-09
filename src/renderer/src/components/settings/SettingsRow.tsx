import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

type Props = {
  title: string
  description?: ReactNode
  /** The control (switch, button) or the value, shown right of the text; below it in a narrow panel. */
  control?: ReactNode
  /** Content that belongs to this setting but does not fit beside it. */
  detail?: ReactNode
}

/**
 * One setting: name and help left, control right (settings-dialog template). The line stacks when
 * the panel itself is narrow (`.mw-settings-line` in globals.css uses a container query).
 */
export function SettingsRow({ title, description, control, detail }: Props) {
  return (
    <VStack padding={4} gap={2}>
      <div className="mw-settings-line">
        <VStack gap={0.5} className="mw-settings-text">
          <Text type="label">{title}</Text>
          {description && (
            <Text type="supporting" color="secondary">
              {description}
            </Text>
          )}
        </VStack>
        {control && <div className="mw-settings-control">{control}</div>}
      </div>
      {detail}
    </VStack>
  )
}
