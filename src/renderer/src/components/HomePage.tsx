import { useState } from 'react'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import type { ClaudeStatus } from '@shared/claude'
import { DESTINATIONS, kindOf } from '@shared/generation'
import type { DestinationId, Kind } from '@shared/generation'
import { attentionItems } from '../lib/home-view'
import type { AttentionItem } from '../lib/home-view'
import { invoke } from '../lib/ipc'
import { useBrand } from '../lib/use-brand'
import { useCollections } from '../lib/use-collections'
import { useFreeDisk } from '../lib/use-free-disk'
import { useGallery } from '../lib/use-gallery'
import { useGenerations } from '../lib/use-generations'
import { useLoad } from '../lib/use-load'
import { useModules } from '../lib/use-modules'
import { AttentionCard } from './home/AttentionCard'
import { CollectionsList } from './home/CollectionsList'
import { ContinueRow } from './home/ContinueRow'
import { KpiRow } from './home/KpiRow'
import { HomeLanding } from './home/HomeLanding'
import { LowDiskBanner } from './LowDiskBanner'
import { StartDialog } from './StartDialog'

type Props = {
  onOpen: (id: string) => void
  onNavigate: (page: 'gallery' | 'collections' | 'brand' | 'storage' | 'setup') => void
  status: ClaudeStatus | null
  onOpenStatus: () => void
}

const loadUsage = () => invoke('storage:usage', {})

/** Dashboard: start something, see the numbers, pick up where you left off, fix what needs it. */
export function HomePage({ onOpen, onNavigate, status, onOpenStatus }: Props) {
  const { create } = useGenerations()
  const gallery = useGallery()
  const collections = useCollections()
  const brand = useBrand()
  const storage = useLoad(loadUsage, null)
  const mods = useModules()
  const freeBytes = useFreeDisk()
  const [starting, setStarting] = useState<{ kind?: Kind } | null>(null)

  const [isBusy, setBusy] = useState(false)
  const startNow = async (destination: DestinationId, message: string | undefined) => {
    setBusy(true)
    try {
      const g = await create(kindOf(destination), destination)
      if (message)
        // chat:send resolves when the whole turn ends: do not wait, open the chat now.
        void invoke('chat:send', {
          id: g.id,
          message: { kind: 'text', text: message },
          mode: 'queue',
        }).catch(() => undefined)
      onOpen(g.id)
    } finally {
      setBusy(false)
    }
  }

  const act = (item: AttentionItem) => {
    const a = item.action
    if (a?.kind === 'claude') onOpenStatus()
    else if (a?.kind === 'install') mods.install(a.moduleId)
    else if (a?.kind === 'repair') mods.repair(a.moduleId)
  }
  const retry = (fn: () => Promise<void>) => () => void fn()

  return (
    <Stack gap={6}>
      <LowDiskBanner freeBytes={freeBytes} onOpenStorage={() => onNavigate('storage')} />
      <HomeLanding
        isBusy={isBusy}
        onStart={(destination, message) => void startNow(destination, message)}
        onMoreOptions={(kind) => setStarting({ kind })}
      />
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
        onStart={() => setStarting({})}
      />
      <Grid columns={{ minWidth: 320, repeat: 'fill' }} gap={5} align="start">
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
      <StartDialog
        isOpen={starting !== null}
        kind={starting?.kind}
        onClose={() => setStarting(null)}
        collections={collections.collections}
        onCreate={(destination, designBrief, collectionId) =>
          create(
            DESTINATIONS.find((d) => d.id === destination)!.kind,
            destination,
            undefined,
            designBrief,
            collectionId,
          )
        }
        onCreated={(g) => onOpen(g.id)}
      />
    </Stack>
  )
}
