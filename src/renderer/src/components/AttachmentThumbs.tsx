import { Text } from '@astryxdesign/core/Text'

/** An image or library reference attached to a message. `src` is an image address (data or app-media). */
export type AttachmentView = { id: string; name: string; src?: string }

type Props = { attachments?: readonly AttachmentView[]; maxShown?: number }

const tile = {
  width: '4rem',
  height: '4rem',
  borderRadius: 'var(--radius-element)',
  objectFit: 'cover',
  background: 'var(--color-background-muted)',
  display: 'grid',
  placeItems: 'center',
  overflow: 'hidden',
  flex: 'none',
} as const

/** Small rounded thumbnails above the text of a user message; shows "+N" past `maxShown`. */
export function AttachmentThumbs({ attachments = [], maxShown = 4 }: Props) {
  if (attachments.length === 0) return null
  const shown = attachments.slice(0, maxShown)
  const extra = attachments.length - shown.length
  return (
    <div
      role="list"
      aria-label="Attachments"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}
    >
      {shown.map((a) =>
        a.src ? (
          <img key={a.id} role="listitem" src={a.src} alt={a.name} style={tile} />
        ) : (
          <div key={a.id} role="listitem" aria-label={a.name} title={a.name} style={tile}>
            <Text type="supporting" size="sm">
              {a.name.slice(0, 3)}
            </Text>
          </div>
        ),
      )}
      {extra > 0 && (
        <div style={tile} aria-label={`${extra} more`}>
          <Text type="supporting">+{extra}</Text>
        </div>
      )}
    </div>
  )
}
