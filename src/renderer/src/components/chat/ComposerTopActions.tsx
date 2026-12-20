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
  /** Spec 064: pick an audio file as the voiceover. */
  onAddVoiceover: () => void
  elements: readonly Element[]
  onMention: (element: Element) => void
}

const WaveIcon = (props: SVGProps<SVGSVGElement>): ReactNode => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path d="M2 8h1M5 5v6M8 3v10M11 5v6M14 8h-1" strokeLinecap="round" />
  </svg>
)

const PlusIcon = (props: SVGProps<SVGSVGElement>): ReactNode => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path d="M8 3v10M3 8h10" strokeLinecap="round" />
  </svg>
)

/** AC-5: the composer's actions on top, as in the template: plus to attach, element mentions, research switch. */
export function ComposerTopActions({
  canAttach,
  onAttach,
  onAddVoiceover,
  elements,
  onMention,
}: Props): ReactNode {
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
      <IconButton
        label="Add voiceover"
        tooltip="Add your own voiceover (audio file)"
        icon={<Icon icon={WaveIcon} />}
        variant="ghost"
        size="sm"
        onClick={onAddVoiceover}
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
