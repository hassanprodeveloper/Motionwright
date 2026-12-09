import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { DesignBriefDialog } from './DesignBriefDialog'

/** "Copy design": opens the design brief dialog for a generation (chat header and Gallery detail). */
export function CopyDesignButton({
  generationId,
  isIconOnly,
}: {
  generationId: string
  /** A copy icon (the artifact panel header) instead of the labelled button. */
  isIconOnly?: boolean
}) {
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <Button
        label="Copy design"
        size="sm"
        variant={isIconOnly ? 'ghost' : undefined}
        isIconOnly={isIconOnly}
        icon={isIconOnly ? <Icon icon="copy" size="sm" /> : undefined}
        onClick={() => setOpen(true)}
      />
      <DesignBriefDialog
        generationId={generationId}
        isOpen={isOpen}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
