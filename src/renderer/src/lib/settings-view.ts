import type { ClaudeStatus } from '@shared/claude'
import type { StorageUsage } from '@shared/storage'
import { formatSize } from './storage-view'

export type SettingsPanelId = 'general' | 'claude' | 'storage' | 'tools' | 'diagnostics' | 'about'

export type SettingsPanel = { id: SettingsPanelId; label: string; description: string }

/** The one list the category rail and the phone tab strip both read (settings-dialog template). */
export const SETTINGS_PANELS: SettingsPanel[] = [
  { id: 'general', label: 'General', description: 'How the assistant behaves in every chat.' },
  { id: 'claude', label: 'Claude', description: 'Your Claude connection, plan and limits.' },
  { id: 'storage', label: 'Storage and data', description: 'Where your work is kept on disk.' },
  { id: 'tools', label: 'Tools', description: 'The helper programs the app uses to make videos.' },
  { id: 'diagnostics', label: 'Diagnostics', description: 'Help for bug reports.' },
  { id: 'about', label: 'About', description: 'Version and licences.' },
]

export const DEFAULT_SETTINGS_PANEL: SettingsPanelId = 'general'

export type Fact = { label: string; value: string }

/** Facts about the Claude CLI that are safe to show (never an email or organisation). */
export function claudeFacts(status: ClaudeStatus | null): Fact[] {
  if (!status || !('version' in status)) return []
  const plan = 'plan' in status && status.plan ? [{ label: 'Plan', value: status.plan }] : []
  return [
    { label: 'Version', value: status.version },
    ...plan,
    { label: 'Location', value: status.path },
  ]
}

export function storageSummary(usage: StorageUsage): {
  used: string
  free: string
  generations: number
} {
  const used = Object.values(usage.categories).reduce((n, b) => n + b, 0)
  return {
    used: formatSize(used),
    free: formatSize(usage.freeBytes),
    generations: usage.generations.length,
  }
}

/** Storage lists only generations that have a video, so the count is called videos. */
export const videosLabel = (n: number): string => `${n} ${n === 1 ? 'video' : 'videos'}`
