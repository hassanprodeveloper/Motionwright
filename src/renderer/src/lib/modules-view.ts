import type { ModuleState, ModuleView } from '@shared/modules'

export function formatBytes(bytes: number): string {
  const mb = bytes / 1024 ** 2
  if (mb < 1024) return `${Math.round(mb)} MB`
  return `${(mb / 1024).toFixed(1)} GB`
}

export type ModuleAction = { label: string; kind: 'install' | 'repair' | 'cancel' }

export function moduleAction(state: ModuleState): ModuleAction | undefined {
  if (state === 'missing') return { label: 'Install', kind: 'install' }
  if (state === 'broken') return { label: 'Repair', kind: 'repair' }
  if (state === 'downloading') return { label: 'Cancel', kind: 'cancel' }
  return undefined
}

type BadgeVariant = 'success' | 'warning' | 'error' | 'neutral' | 'info'

export function moduleBadge(state: ModuleState): { label: string; variant: BadgeVariant } {
  const map: Record<ModuleState, { label: string; variant: BadgeVariant }> = {
    ready: { label: 'Ready', variant: 'success' },
    missing: { label: 'Not installed', variant: 'warning' },
    downloading: { label: 'Downloading', variant: 'info' },
    installing: { label: 'Installing', variant: 'info' },
    broken: { label: 'Needs repair', variant: 'error' },
    unavailable: { label: 'Not available here', variant: 'neutral' },
  }
  return map[state]
}

export function progressPercent(progress: ModuleView['progress']): number {
  if (!progress || progress.totalBytes <= 0) return 0
  return Math.round((progress.doneBytes / progress.totalBytes) * 100)
}
