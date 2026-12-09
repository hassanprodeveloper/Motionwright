import { Token } from '@astryxdesign/core/Token'
import type { AttachmentView } from './AttachmentThumbs'

type Props = {
  attachments?: readonly AttachmentView[]
  onRemove: (id: string) => void
}

const thumb = {
  width: '1.25rem',
  height: '1.25rem',
  borderRadius: 'var(--radius-inner)',
  objectFit: 'cover',
} as const

/** What will be sent along, as the template's removable tokens (a small thumbnail and the name). */
export function AttachmentChips({ attachments = [], onRemove }: Props) {
  if (attachments.length === 0) return null
  return (
    <div
      role="list"
      aria-label="Attachments to send"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-1)' }}
    >
      {attachments.map((a) => (
        <div key={a.id} role="listitem">
          <Token
            label={a.name}
            icon={a.src ? <img src={a.src} alt="" style={thumb} /> : undefined}
            onRemove={() => onRemove(a.id)}
          />
        </div>
      ))}
    </div>
  )
}
