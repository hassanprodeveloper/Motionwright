import type { ReactNode } from 'react'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Stack } from '@astryxdesign/core/Stack'

type Props = {
  isOpen: boolean
  onClose: () => void
  title: ReactNode
  /** Fixed at the bottom, always visible (the action buttons). */
  footer?: ReactNode
  /** CSS width, e.g. "min(44rem, 92vw)". */
  width?: string
  children: ReactNode
}

/**
 * The one modal shell (spec 022): capped to the viewport, the body scrolls,
 * the header and the footer stay visible.
 */
export function AppModal({ isOpen, onClose, title, footer, width, children }: Props) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width={width}
      maxHeight="calc(100dvh - 4rem)"
      padding={0}
    >
      <div
        data-testid="app-modal"
        style={{ display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: 'inherit' }}
      >
        <div style={{ flex: '0 0 auto', padding: 'var(--spacing-4) var(--spacing-4) 0' }}>
          <DialogHeader
            title={title}
            onOpenChange={(open) => !open && onClose()}
            hasDivider={false}
          />
        </div>
        <div
          data-testid="app-modal-body"
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            padding: 'var(--spacing-4)',
          }}
        >
          {children}
        </div>
        {footer && (
          <div
            data-testid="app-modal-footer"
            style={{ flex: '0 0 auto', padding: 'var(--spacing-4)' }}
          >
            <Stack direction="horizontal" gap={2}>
              {footer}
            </Stack>
          </div>
        )}
      </div>
    </Dialog>
  )
}
