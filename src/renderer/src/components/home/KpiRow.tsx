import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import type { StorageUsage } from '@shared/storage'
import { storageKpi } from '../../lib/home-view'
import type { Load } from './load'
import { KpiCard } from './KpiCard'

type Props = {
  generations: Load<number>
  collections: Load<number>
  kits: Load<number>
  storage: Load<StorageUsage | null>
  onNavigate: (page: 'gallery' | 'collections' | 'brand' | 'storage') => void
}

const count = (l: Load<number>): string | null => (l.isLoaded ? String(l.data) : null)

/** The four numbers, each linking to its page. */
export function KpiRow({ generations, collections, kits, storage, onNavigate }: Props) {
  const used = storage.data ? storageKpi(storage.data) : null
  return (
    <Grid columns={{ minWidth: 200, repeat: 'fill' }} gap={3}>
      <KpiCard
        label="Generations"
        value={count(generations)}
        error={generations.error}
        onRetry={generations.retry}
        action={
          <Button label="Gallery" size="sm" variant="ghost" onClick={() => onNavigate('gallery')} />
        }
      />
      <KpiCard
        label="Collections"
        value={count(collections)}
        error={collections.error}
        onRetry={collections.retry}
        action={
          <Button
            label="Collections"
            size="sm"
            variant="ghost"
            onClick={() => onNavigate('collections')}
          />
        }
      />
      <KpiCard
        label="Brand kits"
        value={count(kits)}
        error={kits.error}
        onRetry={kits.retry}
        action={
          <Button
            label="Brand kits"
            size="sm"
            variant="ghost"
            onClick={() => onNavigate('brand')}
          />
        }
      />
      <KpiCard
        label="Storage used"
        value={used?.value ?? null}
        percent={used?.percent}
        error={storage.error}
        onRetry={storage.retry}
        action={
          <Button label="Storage" size="sm" variant="ghost" onClick={() => onNavigate('storage')} />
        }
      />
    </Grid>
  )
}
