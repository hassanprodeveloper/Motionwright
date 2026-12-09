import { Token } from '@astryxdesign/core/Token'
import type { AttachmentView } from './AttachmentThumbs'

type Props = {
  attachments?: readonly AttachmentView[]
  onRemove: (id: string) => void
}

/** The strip above the text box listing what will be sent along, each with a remove button. */
export function AttachmentChips({ attachments = [], onRemove }: Props) {
  if (attachments.length === 0) return null
  return (
    <div
      role="list"
      aria-label="Attachments to send"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}
    >
      {attachments.map((a) => (
        <div key={a.id} role="listitem">
          <Token label={a.name} size="sm" onRemove={() => onRemove(a.id)} />
        </div>
      ))}
    </div>
  )
}
