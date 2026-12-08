import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { useBrand } from '../lib/use-brand'
import { BrandCard } from './BrandCard'
import { BrandDeleteDialog } from './BrandDeleteDialog'
import { BrandEditor } from './BrandEditor'

/** Brand kits: cards to edit, duplicate or delete, and the editor with its live preview. */
export function BrandPage() {
  const api = useBrand()
  const [editing, setEditing] = useState<BrandKit | 'new' | null>(null)
  const [deleting, setDeleting] = useState<{ kit: BrandKit; count: number } | undefined>()

  if (editing)
    return (
      <BrandEditor
        key={editing === 'new' ? 'new' : editing.id}
        initial={editing === 'new' ? undefined : editing}
        api={api}
        onClose={() => setEditing(null)}
      />
    )
  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Heading level={1}>Brand kits</Heading>
        <Button label="New kit" variant="primary" onClick={() => setEditing('new')} />
      </Stack>
      {api.isLoaded && api.kits.length === 0 && (
        <Text type="supporting">
          No brand kit yet. Save your colours, fonts and logo once, then pick the kit when you start
          a video.
        </Text>
      )}
      <Grid columns={{ minWidth: 280 }} gap={4}>
        {api.kits.map((kit) => (
          <BrandCard
            key={kit.id}
            kit={kit}
            styles={api.styles}
            onEdit={() => setEditing(kit)}
            onDuplicate={() => void api.duplicate(kit.id)}
            onDelete={() =>
              void api.usage(kit.id).then((t) => setDeleting({ kit, count: t.length }))
            }
          />
        ))}
      </Grid>
      {deleting && (
        <BrandDeleteDialog
          name={deleting.kit.name}
          count={deleting.count}
          onCancel={() => setDeleting(undefined)}
          onConfirm={async () => {
            await api.remove(deleting.kit.id)
            setDeleting(undefined)
          }}
        />
      )}
    </Stack>
  )
}
