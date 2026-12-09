import { Grid } from '@astryxdesign/core/Grid'
import { Text } from '@astryxdesign/core/Text'
import type { CollectionSummary } from '@shared/collection'
import { mediaUrl } from '../lib/build-view'

const frame = {
  width: '100%',
  aspectRatio: '16 / 9',
  display: 'grid',
  placeItems: 'center',
  overflow: 'hidden',
  background: 'var(--color-background-muted)',
} as const

/** Up to four thumbnails of the collection's items, or a placeholder while it has none. */
export function CollectionCover({ covers }: { covers: CollectionSummary['coverThumbnails'] }) {
  if (covers.length === 0)
    return (
      <div style={frame}>
        <Text type="supporting">No previews yet</Text>
      </div>
    )
  return (
    <div style={frame}>
      <Grid columns={2} gap={0.5}>
        {covers.map((c) => (
          <img
            key={c.generationId}
            src={mediaUrl(c.generationId, c.path)}
            alt=""
            style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
          />
        ))}
      </Grid>
    </div>
  )
}
