import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { useBrand } from '../lib/use-brand'
import { useBrandDrafts } from '../lib/use-brand-drafts'
import { BrandCard } from './BrandCard'
import { BrandDeleteDialog } from './BrandDeleteDialog'
import { BrandDraftCard } from './BrandDraftCard'
import { BrandEditor } from './BrandEditor'
import { BrandSessionPage } from './BrandSessionPage'
import { PageHeader } from './PageHeader'
import { DataState } from './states/DataState'
import { screenState } from '../lib/screen-state'

/** Brand kits: cards to edit, duplicate or delete, and the editor with its live preview. */
type Props = {
  /** Tells the shell when a brand kit session is open, so it can give the session the whole area. */
  onSessionChange?: (isOpen: boolean) => void
}

export function BrandPage({ onSessionChange }: Props) {
  const api = useBrand()
  const ai = useBrandDrafts(api.reload)
  const [editing, setEditing] = useState<BrandKit | 'new' | null>(null)
  const [deleting, setDeleting] = useState<
    { kit: BrandKit; count: number; collections: number } | undefined
  >()

  const isSessionOpen = Boolean(ai.openId) || editing !== null
  useEffect(() => {
    onSessionChange?.(isSessionOpen)
    return () => onSessionChange?.(false)
  }, [isSessionOpen, onSessionChange])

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
      <PageHeader
        title="Brand kits"
        subtitle={
          ai.drafts.length > 0
            ? "Drafts are still being made and can't be used in a video until you finish them."
            : undefined
        }
        actions={
          <>
            <Button label="Create with AI" onClick={() => void ai.start(null)} />
            <Button label="New kit" variant="primary" onClick={() => setEditing('new')} />
          </>
        }
      />
      {ai.error && <Text type="supporting">{ai.error}</Text>}
      <DataState
        state={screenState({
          isLoaded: api.isLoaded,
          error: api.error,
          count: api.kits.length + ai.drafts.length,
        })}
        error={api.error}
        onRetry={() => void api.retry()}
        empty={{
          title: 'No brand kit yet',
          description:
            'Save your colours, fonts and logo once, then pick the kit when you start a video.',
          actions: <Button label="New kit" variant="primary" onClick={() => setEditing('new')} />,
        }}
      >
        <Grid columns={{ minWidth: 260, max: 4 }} gap={4}>
          {ai.drafts.map((d) => (
            <BrandDraftCard
              key={d.id}
              draft={d}
              onContinue={() => ai.open(d.id)}
              onDiscard={() => void ai.discard(d.id)}
            />
          ))}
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
      </DataState>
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
