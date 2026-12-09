import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { attachmentViews } from '../lib/attach-view'
import type { Attachments } from '../lib/use-attachments'
import { AttachmentChips } from './AttachmentChips'

/** The chips of the images waiting to be sent, and the plain reasons for anything that was refused. */
export function ComposerAttachments({
  generationId,
  attach,
}: {
  generationId: string
  attach: Attachments
}) {
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-2)' }}>
      <AttachmentChips
        attachments={attachmentViews(generationId, attach.items)}
        onRemove={attach.remove}
      />
      {attach.problems.length > 0 && (
        <div role="alert" style={{ display: 'grid', gap: 'var(--spacing-1)' }}>
          {attach.problems.map((p) => (
            <div key={p} style={{ color: 'var(--color-text-error)' }}>
              <Text size="sm" color="inherit">
                {p}
              </Text>
            </div>
          ))}
          <div>
            <Button label="Dismiss" size="sm" variant="ghost" onClick={attach.dismissProblems} />
          </div>
        </div>
      )}
    </div>
  )
}
