import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { ResizeHandle, useResizable } from '@astryxdesign/core/Resizable'
import { Section } from '@astryxdesign/core/Section'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Toolbar } from '@astryxdesign/core/Toolbar'
import { ArtifactBody } from './ArtifactBody'
import type { ArtifactProps } from './ArtifactBody'

type Props = ArtifactProps & {
  /** The newest version ("v3"), named in the header; absent before the first video. */
  currentVersionId?: string
  onClose: () => void
}

/**
 * The template's artifact side panel: a resizable column beside the chat (its width is remembered)
 * showing the live preview, the versions and the design brief of this generation.
 */
export function ArtifactPanel({ currentVersionId, onClose, ...body }: Props) {
  const resize = useResizable({
    defaultSize: 440,
    minSize: 320,
    maxSize: 760,
    autoSaveId: 'chat-artifact-panel',
  })
  return (
    <>
      <ResizeHandle
        direction="horizontal"
        resizable={resize.props}
        isReversed
        pillPlacement="start"
        hasDivider
        label="Resize preview panel"
      />
      <Card
        variant="transparent"
        height="100%"
        padding={0}
        style={{
          width: resize.size,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <Toolbar
          label="Preview actions"
          dividers={['bottom']}
          startContent={
            <Stack direction="horizontal" gap={3} vAlign="center">
              <Icon icon="viewColumns" size="sm" color="secondary" />
              <Stack gap={0}>
                <Text type="label" weight="semibold">
                  Preview
                </Text>
                <Text type="supporting" color="secondary">
                  {currentVersionId ? `${currentVersionId} · latest` : 'Nothing made yet'}
                </Text>
              </Stack>
            </Stack>
          }
          endContent={
            <Button
              label="Close preview"
              variant="ghost"
              size="sm"
              isIconOnly
              icon={<Icon icon="close" size="sm" />}
              onClick={onClose}
            />
          }
        />
        <Section variant="transparent" style={{ flex: 1, overflowY: 'auto' }}>
          <ArtifactBody {...body} />
        </Section>
      </Card>
    </>
  )
}
