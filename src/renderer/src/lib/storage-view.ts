import { LOW_DISK_ERROR_BYTES, LOW_DISK_WARN_BYTES } from '@shared/storage'
import type { ClearPreview, ExportProgress, StorageCategory, StorageUsage } from '@shared/storage'
import type { ModuleState } from '@shared/modules'

export function formatSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(1)} ${units[unit]}`
}

const LABELS: Record<StorageCategory, string> = {
  outputs: 'Current videos',
  history: 'Version history',
  working: 'Working files',
  libraries: 'Voice and music libraries',
  trash: 'Trash',
  modules: 'Downloaded tools',
  other: 'Other',
}

export type CategoryRow = {
  category: StorageCategory
  label: string
  bytes: number
  percent: number
}

/** One row per category, in a fixed order, with its share of the space the app uses. */
export function categoryRows(usage: StorageUsage): CategoryRow[] {
  const total = Object.values(usage.categories).reduce((n, b) => n + b, 0)
  return (Object.keys(LABELS) as StorageCategory[]).map((category) => {
    const bytes = usage.categories[category]
    return {
      category,
      label: LABELS[category],
      bytes,
      percent: total === 0 ? 0 : Math.round((bytes / total) * 100),
    }
  })
}

export type DiskLevel = 'ok' | 'warning' | 'error'

/** Under 5 GB free warns, under 1 GB is an error (spec 016). */
export function diskLevel(freeBytes: number): DiskLevel {
  if (freeBytes < LOW_DISK_ERROR_BYTES) return 'error'
  if (freeBytes < LOW_DISK_WARN_BYTES) return 'warning'
  return 'ok'
}

/** The sentence shown before a clear-history confirmation; the button repeats the amount. */
export function freesLabel(preview: ClearPreview): string {
  if (preview.bytes === 0) return 'Nothing to clear'
  const n = preview.perGeneration.length
  return `Frees ${formatSize(preview.bytes)} from ${n} ${n === 1 ? 'generation' : 'generations'}`
}

const DAY_MS = 86_400_000

export function expiryLabel(expiresAt: string, now: number): string {
  const days = Math.round((Date.parse(expiresAt) - now) / DAY_MS)
  if (days <= 0) return 'Empties today'
  return `Empties in ${days} ${days === 1 ? 'day' : 'days'}`
}

export function moduleStorageLabel(state: ModuleState, bytes: number): string {
  return state === 'ready' || state === 'broken' ? `${formatSize(bytes)} on disk` : 'Not installed'
}

export function exportLabel(progress: ExportProgress | null): string {
  if (!progress) return ''
  if (progress.stage === 'counting') return 'Counting files'
  if (progress.stage === 'writing')
    return `Saved ${progress.doneFiles} of ${progress.totalFiles} files`
  if (progress.stage === 'done') return 'Export saved'
  if (progress.stage === 'cancelled') return 'Export cancelled'
  return `Export failed: ${progress.error ?? 'unknown error'}`
}
