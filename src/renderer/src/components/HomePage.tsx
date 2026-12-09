import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import type { ClaudeStatus } from '@shared/claude'
import { attentionItems } from '../lib/home-view'
import type { AttentionItem } from '../lib/home-view'
import { invoke } from '../lib/ipc'
import { useBrand } from '../lib/use-brand'
import { useCollections } from '../lib/use-collections'
import { useFreeDisk } from '../lib/use-free-disk'
import { useGallery } from '../lib/use-gallery'
import { useLoad } from '../lib/use-load'
import { useModules } from '../lib/use-modules'
import { AttentionCard } from './home/AttentionCard'
import { CollectionsList } from './home/CollectionsList'
import { ContinueRow } from './home/ContinueRow'
import { KpiRow } from './home/KpiRow'
import { LowDiskBanner } from './LowDiskBanner'
import { PageHeader } from './PageHeader'

type Props = {
  onOpen: (id: string) => void
  onNavigate: (page: 'gallery' | 'collections' | 'brand' | 'storage' | 'setup') => void
  status: ClaudeStatus | null
  onOpenStatus: () => void
  /** Open the New with Agent dialog. */
  onStart: () => void
}

const loadUsage = () => invoke('storage:usage', {})

/** Dashboard: see the numbers, pick up where you left off, fix what needs it. */
export function HomePage({ onOpen, onNavigate, status, onOpenStatus, onStart }: Props) {
  const gallery = useGallery()
  const collections = useCollections()
  const brand = useBrand()
  const storage = useLoad(loadUsage, null)
  const mods = useModules()
  const freeBytes = useFreeDisk()

  const act = (item: AttentionItem) => {
    const a = item.action
    if (a?.kind === 'claude') onOpenStatus()
    else if (a?.kind === 'install') mods.install(a.moduleId)
    else if (a?.kind === 'repair') mods.repair(a.moduleId)
  }
  const retry = (fn: () => Promise<void>) => () => void fn()

  return (
    <Stack gap={6}>
      <PageHeader
        title="Home"
        subtitle="Pick up where you left off, or start something new."
        actions={<Button label="New with Agent" variant="primary" onClick={onStart} />}
      />
      <LowDiskBanner freeBytes={freeBytes} onOpenStorage={() => onNavigate('storage')} />
      <KpiRow
        generations={{ ...gallery, data: gallery.items.length, retry: retry(gallery.retry) }}
        collections={{
          ...collections,
          data: collections.collections.length,
          retry: retry(collections.retry),
        }}
        kits={{ ...brand, data: brand.kits.length, retry: retry(brand.retry) }}
        storage={{ ...storage, retry: retry(storage.retry) }}
        onNavigate={onNavigate}
      />
      <ContinueRow
        gallery={{ ...gallery, data: gallery.items, retry: retry(gallery.retry) }}
        onOpen={onOpen}
        onOpenGallery={() => onNavigate('gallery')}
        onStart={onStart}
      />
      <Grid columns={{ minWidth: 320, repeat: 'fit' }} gap={5} align="start">
        <CollectionsList
          collections={{
            ...collections,
            data: collections.collections,
            retry: retry(collections.retry),
          }}
          onOpenAll={() => onNavigate('collections')}
        />
        <AttentionCard
          items={attentionItems(status, mods.modules)}
          error={mods.error}
          onRetry={retry(mods.retry)}
          onAction={act}
        />
      </Grid>
    </Stack>
  )
}
