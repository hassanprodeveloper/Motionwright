import { Card } from '@astryxdesign/core/Card'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { ResizeHandle, useResizable } from '@astryxdesign/core/Resizable'
import { Section } from '@astryxdesign/core/Section'
import type { ReactNode } from 'react'

type Props = { children: ReactNode }

/** The draft kit as a resizable column beside the chat (its width is remembered), like the preview panel. */
export function BrandDraftColumn({ children }: Props) {
  const resize = useResizable({
    defaultSize: 440,
    minSize: 340,
    maxSize: 760,
    autoSaveId: 'brand-draft-panel',
  })
  return (
    <>
      <ResizeHandle
        direction="horizontal"
        resizable={resize.props}
        isReversed
        pillPlacement="start"
        hasDivider
        label="Resize draft panel"
      />
      <Card
        variant="transparent"
        height="100%"
        padding={0}
        style={{ width: resize.size, flexShrink: 0, display: 'flex', flexDirection: 'column' }}
      >
        <Section variant="transparent" style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </Section>
      </Card>
    </>
  )
}

type DrawerProps = Props & { isOpen: boolean; onOpenChange: (isOpen: boolean) => void }

/** The narrow-window form of the draft panel: the same content in a slide-over. */
export function BrandDraftDrawer({ isOpen, onOpenChange, children }: DrawerProps) {
  return (
    <Drawer isOpen={isOpen} onOpenChange={onOpenChange} label="Draft brand kit" width="32rem">
      <DrawerHeader title="Draft brand kit" onOpenChange={onOpenChange} hasDivider />
      {children}
    </Drawer>
  )
}
