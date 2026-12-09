import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import type { AttachmentView } from './AttachmentThumbs'

type Props = {
  attachments?: readonly AttachmentView[]
  onRemove: (id: string) => void
}

const chip = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
  padding: 'var(--spacing-1)',
  paddingRight: 'var(--spacing-2)',
  borderRadius: 'var(--radius-element)',
  background: 'var(--color-background-muted)',
  maxWidth: '14rem',
} as const

const thumb = {
  width: '2.5rem',
  height: '2.5rem',
  borderRadius: 'var(--radius-element)',
  objectFit: 'cover',
  flex: 'none',
} as const

/** The strip above the text box listing what will be sent along: a thumbnail, the name and a remove button. */
export function AttachmentChips({ attachments = [], onRemove }: Props) {
  if (attachments.length === 0) return null
  return (
    <div
      role="list"
      aria-label="Attachments to send"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}
    >
      {attachments.map((a) => (
        <div key={a.id} role="listitem" style={chip}>
          {a.src && <img src={a.src} alt="" style={thumb} />}
          <div style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <Text size="sm">{a.name}</Text>
          </div>
          <IconButton
            label={`Remove ${a.name}`}
            size="sm"
            variant="ghost"
            icon={<Icon icon="close" />}
            onClick={() => onRemove(a.id)}
          />
        </div>
      ))}
    </div>
  )
}
