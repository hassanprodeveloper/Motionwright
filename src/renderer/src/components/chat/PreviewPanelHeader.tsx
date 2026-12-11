import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Timestamp } from '@astryxdesign/core/Timestamp'
import type { PreviewHeaderView } from '../../lib/chat/preview-header'

type Props = {
  view: PreviewHeaderView
  versionId: string
  onSelectVersion: (versionId: string) => void
  onClose: () => void
}

/** AC-4: title, kind and update time; a version menu (switch only), copy and close. */
export function PreviewPanelHeader({
  view,
  versionId,
  onSelectVersion,
  onClose,
}: Props): ReactNode {
  const { copyText } = view
  return (
    <Stack direction="horizontal" gap={2} vAlign="center">
      <StackItem size="fill">
        <Stack gap={0}>
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Text weight="semibold">{view.title}</Text>
            <Badge label={view.kind} />
          </Stack>
          {view.updatedAt && (
            <Text type="supporting" color="secondary">
              Updated <Timestamp value={view.updatedAt} format="relative" />
            </Text>
          )}
        </Stack>
      </StackItem>
      {view.versions.length > 0 && (
        <DropdownMenu
          button={{ label: versionId, variant: 'secondary', size: 'sm' }}
          alignment="end"
          items={view.versions.map((v) => ({
            id: v.id,
            label: v.label,
            icon: v.isOpen ? <Icon icon="check" /> : undefined,
            onClick: () => onSelectVersion(v.id),
          }))}
        />
      )}
      <IconButton
        label="Copy file path"
        tooltip="Copy file path"
        icon={<Icon icon="copy" />}
        variant="ghost"
        size="sm"
        isDisabled={!copyText}
        onClick={() => copyText && void navigator.clipboard.writeText(copyText)}
      />
      <Button label="Close" variant="ghost" size="sm" onClick={onClose} />
    </Stack>
  )
}
