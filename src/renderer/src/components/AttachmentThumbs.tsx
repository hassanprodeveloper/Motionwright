import { Text } from '@astryxdesign/core/Text'

/** An image or library reference attached to a message. `src` is an image address (data or app-media). */
export type AttachmentView = {
  id: string
  name: string
  src?: string
  /** The full image, shown when a thumbnail is opened. */
  full?: string
}

type Props = {
  attachments?: readonly AttachmentView[]
  maxShown?: number
  /** Tile edge as a CSS length; the bubble uses the default, queued cards a smaller one. */
  size?: string
  /** Which side the tiles sit on; the user's bubble is right-aligned, so `end` keeps them with the message. */
  align?: 'start' | 'end'
  /** Called when a thumbnail is clicked (opens the lightbox). */
  onOpen?: (attachment: AttachmentView) => void
}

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
export function AttachmentThumbs({ attachments = [], maxShown = 4, size, align = 'end', onOpen }: Props) {
  const box = size ? { ...tile, width: size, height: size } : tile
  if (attachments.length === 0) return null
  const shown = attachments.slice(0, maxShown)
  const extra = attachments.length - shown.length
  return (
    <div
      role="list"
      aria-label="Attachments"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--spacing-2)',
        alignSelf: align === 'end' ? 'flex-end' : 'flex-start',
        justifyContent: align === 'end' ? 'flex-end' : 'flex-start',
      }}
    >
      {shown.map((a) =>
        a.src ? (
          <img
            key={a.id}
            role="listitem"
            src={a.src}
            alt={a.name}
            title={onOpen ? `Open ${a.name}` : a.name}
            style={{ ...box, cursor: onOpen ? 'zoom-in' : undefined }}
            onClick={onOpen && (() => onOpen(a))}
          />
        ) : (
          <div key={a.id} role="listitem" aria-label={a.name} title={a.name} style={box}>
            <Text type="supporting" size="sm">
              {a.name.slice(0, 3)}
            </Text>
          </div>
        ),
      )}
      {extra > 0 && (
        <div style={box} aria-label={`${extra} more`}>
          <Text type="supporting">+{extra}</Text>
        </div>
      )}
    </div>
  )
}
