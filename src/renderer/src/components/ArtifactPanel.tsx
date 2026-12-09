import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { ResizeHandle, useResizable } from '@astryxdesign/core/Resizable'
import { Section } from '@astryxdesign/core/Section'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Toolbar } from '@astryxdesign/core/Toolbar'
import { panelSubtitle, selectedVersion, versionRows } from '../lib/versions-view'
import { ArtifactBody } from './ArtifactBody'
import type { ArtifactProps } from './ArtifactBody'
import { CopyDesignButton } from './CopyDesignButton'

type Props = ArtifactProps & {
  /** The generation's title and kind ("Video"), named in the header. */
  title: string
  kind: string
  onClose: () => void
}

/**
 * The template's artifact side panel: a resizable column beside the chat (its width is remembered)
 * showing the live preview, the versions and the design brief of this generation.
 */
export function ArtifactPanel({ title, kind, onClose, ...body }: Props) {
  const shown = selectedVersion(body.versions, body.pickedId)
  const rows = versionRows(body.versions)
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
                  {title}
                </Text>
                <Text type="supporting" color="secondary">
                  {panelSubtitle(kind, shown)}
                </Text>
              </Stack>
            </Stack>
          }
          endContent={
            <Stack direction="horizontal" gap={1} vAlign="center">
              {shown && (
                <DropdownMenu
                  button={{ label: shown.id, variant: 'ghost', size: 'sm' }}
                  alignment="end"
                  items={rows.map((r) => ({
                    id: r.id,
                    label: `${r.id}${r.isCurrent ? ' · current' : ''}`,
                    description: r.request,
                    onClick: () => body.onPick?.(r.isCurrent ? undefined : r.id),
                  }))}
                />
              )}
              <CopyDesignButton generationId={body.generationId} isIconOnly />
              <Button
                label="Close preview"
                variant="ghost"
                size="sm"
                isIconOnly
                icon={<Icon icon="close" size="sm" />}
                onClick={onClose}
              />
            </Stack>
          }
        />
        <Section variant="transparent" style={{ flex: 1, overflowY: 'auto' }}>
          <ArtifactBody {...body} />
        </Section>
      </Card>
    </>
  )
}
