import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { useBrand } from '../lib/use-brand'
import { useBrandDrafts } from '../lib/use-brand-drafts'
import { BrandCard } from './BrandCard'
import { BrandDeleteDialog } from './BrandDeleteDialog'
import { BrandDraftsList } from './BrandDraftsList'
import { BrandEditor } from './BrandEditor'
import { BrandSessionPage } from './BrandSessionPage'

/** Brand kits: cards to edit, duplicate or delete, and the editor with its live preview. */
export function BrandPage() {
  const api = useBrand()
  const ai = useBrandDrafts(api.reload)
  const [editing, setEditing] = useState<BrandKit | 'new' | null>(null)
  const [deleting, setDeleting] = useState<
    { kit: BrandKit; count: number; collections: number } | undefined
  >()

  if (ai.openId)
    return <BrandSessionPage key={ai.openId} id={ai.openId} onClose={() => void ai.close()} />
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
        <Button label="Create with AI" onClick={() => void ai.start(null)} />
      </Stack>
      {ai.error && <Text type="supporting">{ai.error}</Text>}
      <BrandDraftsList
        drafts={ai.drafts}
        onContinue={ai.open}
        onDiscard={(id) => void ai.discard(id)}
      />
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
            onImprove={() => void ai.start(kit.id)}
            onDuplicate={() => void api.duplicate(kit.id)}
            onDelete={() =>
              void api
                .usage(kit.id)
                .then((u) =>
                  setDeleting({ kit, count: u.titles.length, collections: u.collections.length }),
                )
            }
          />
        ))}
      </Grid>
      {deleting && (
        <BrandDeleteDialog
          name={deleting.kit.name}
          count={deleting.count}
          collections={deleting.collections}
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
