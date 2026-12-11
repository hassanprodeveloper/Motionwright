import type { ClaudeStatus } from '@shared/claude'

export type SettingsPanelId =
  'general' | 'voice' | 'claude' | 'storage' | 'tools' | 'diagnostics' | 'about'

export type SettingsPanel = { id: SettingsPanelId; label: string; description: string }

/** The one list the category rail and the phone tab strip both read (settings-dialog template). */
export const SETTINGS_PANELS: SettingsPanel[] = [
  { id: 'general', label: 'General', description: 'How the assistant behaves in every chat.' },
  { id: 'voice', label: 'Voice', description: 'Talk instead of typing in the prompt box.' },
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
