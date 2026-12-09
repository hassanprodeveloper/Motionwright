import type { ClaudeStatus } from '@shared/claude'
import type { CollectionSummary } from '@shared/collection'
import { DESTINATIONS } from '@shared/generation'
import type { Kind } from '@shared/generation'
import type { ModuleView } from '@shared/modules'
import type { StorageUsage } from '@shared/storage'
import { itemCountLabel } from './collection-view'
import { formatBytes } from './modules-view'
import { readinessView } from './readiness-view'
import { formatSize } from './storage-view'

const TILE_TITLES: { kind: Kind; title: string }[] = [
  { kind: 'video', title: 'Video' },
  { kind: 'image', title: 'Image or poster' },
  { kind: 'slider', title: 'Carousel' },
  { kind: 'pdf', title: 'PDF post' },
]

/** The four "Start something new" tiles; the detail line lists real destinations. */
export function startTiles(): { kind: Kind; title: string; detail: string }[] {
  return TILE_TITLES.map(({ kind, title }) => ({
    kind,
    title,
    detail: DESTINATIONS.filter((d) => d.kind === kind)
      .slice(0, 3)
      .map((d) => d.label)
      .join(', '),
  }))
}

/** Space the app uses, and that as a share of used plus free space on the disk. */
export function storageKpi(usage: StorageUsage): { value: string; percent: number } {
  const used = Object.values(usage.categories).reduce((n, b) => n + b, 0)
  const total = used + usage.freeBytes
  return { value: formatSize(used), percent: total === 0 ? 0 : Math.round((used / total) * 100) }
}

export type AttentionItem = {
  id: string
  label: string
  tone: 'warning' | 'error'
  /** A download or install is running: show progress, no button. */
  isBusy?: boolean
  action?:
    | { label: string; kind: 'install' | 'repair'; moduleId: string }
    | { label: string; kind: 'claude' }
}

/** Only problems and optional downloads. Empty when everything is healthy. */
export function attentionItems(
  status: ClaudeStatus | null,
  modules: readonly ModuleView[],
): AttentionItem[] {
  const items: AttentionItem[] = []
  if (status && status.state !== 'ready')
    items.push({
      id: 'claude',
      label: readinessView(status.state).label,
      tone: status.state === 'not-signed-in' || status.state === 'outdated' ? 'warning' : 'error',
      action: { label: 'Open Claude status', kind: 'claude' },
    })
  for (const m of modules) {
    if (m.state === 'missing')
      items.push({
        id: m.id,
        label: `${m.name} not installed`,
        tone: 'warning',
        action: {
          label: m.sizeBytes > 0 ? `Install (${formatBytes(m.sizeBytes)})` : 'Install',
          kind: 'install',
          moduleId: m.id,
        },
      })
    else if (m.state === 'downloading' || m.state === 'installing')
      items.push({ id: m.id, label: `${m.name} is being installed`, tone: 'warning', isBusy: true })
    else if (m.state === 'broken')
      items.push({
        id: m.id,
        label: `${m.name} needs repair`,
        tone: 'error',
        action: { label: 'Repair', kind: 'repair', moduleId: m.id },
      })
  }
  return items
}

export function collectionSubtitle(
  c: Pick<CollectionSummary, 'destinationLabel' | 'itemCount' | 'brandKitName'>,
): string {
  const parts = [c.destinationLabel, itemCountLabel(c.itemCount)]
  if (c.brandKitName) parts.push(`Kit: ${c.brandKitName}`)
  return parts.join(' · ')
}
