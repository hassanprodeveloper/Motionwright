import type { ReactNode, SVGProps } from 'react'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Stack } from '@astryxdesign/core/Stack'
import type { Element } from '@shared/elements'
import { ResearchSwitch } from './ResearchSwitch'

type Props = {
  /** Undefined while no session is open: attach is off. */
  canAttach: boolean
  onAttach: () => void
  elements: readonly Element[]
  onMention: (element: Element) => void
}

const PlusIcon = (props: SVGProps<SVGSVGElement>): ReactNode => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path d="M8 3v10M3 8h10" strokeLinecap="round" />
  </svg>
)

/** AC-5: the composer's actions on top, as in the template: plus to attach, element mentions, research switch. */
export function ComposerTopActions({ canAttach, onAttach, elements, onMention }: Props): ReactNode {
  return (
    <Stack direction="horizontal" gap={1} vAlign="center">
      <IconButton
        label="Attach images"
        tooltip="Attach images"
        icon={<Icon icon={PlusIcon} />}
        variant="ghost"
        size="sm"
        isDisabled={!canAttach}
        onClick={onAttach}
      />
      <DropdownMenu
        button={{
          label: '@ Element',
          variant: 'ghost',
          size: 'sm',
          isDisabled: elements.length === 0,
        }}
        hasChevron={false}
        placement="above"
        menuMaxHeight={320}
        items={elements.map((e) => ({ id: e.id, label: e.name, onClick: () => onMention(e) }))}
      />
      <ResearchSwitch />
    </Stack>
  )
}
