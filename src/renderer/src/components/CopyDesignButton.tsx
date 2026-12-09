import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { DesignBriefDialog } from './DesignBriefDialog'

/** "Copy design": opens the design brief dialog for a generation (chat header and Gallery detail). */
export function CopyDesignButton({ generationId }: { generationId: string }) {
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <Button label="Copy design" size="sm" onClick={() => setOpen(true)} />
      <DesignBriefDialog
        generationId={generationId}
        isOpen={isOpen}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
