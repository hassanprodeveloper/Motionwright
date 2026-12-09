import type { ReactNode } from 'react'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import type { SettingsPanelId } from '../../lib/settings-view'
import type { Page } from '../../lib/nav-view'
import { AboutPanel } from './AboutPanel'
import { ClaudePanel } from './ClaudePanel'
import { DiagnosticsPanel } from './DiagnosticsPanel'
import { GeneralPanel } from './GeneralPanel'
import { StoragePanel } from './StoragePanel'
import { ToolsPanel } from './ToolsPanel'

export type SettingsClaude = {
  status: ClaudeStatus | null
  usage: ClaudeUsage | null
  isBusy: boolean
  onRefresh: () => void
  onOpenSetup: () => void
}

type Props = {
  panel: SettingsPanelId
  claude: SettingsClaude
  /** Leaves the dialog and opens a page (Storage, Setup). */
  onGo: (page: Page) => void
}

/** The one switch from panel id to panel content. */
export function SettingsPanelBody({ panel, claude, onGo }: Props): ReactNode {
  switch (panel) {
    case 'general':
      return <GeneralPanel />
    case 'claude':
      return <ClaudePanel {...claude} />
    case 'storage':
      return <StoragePanel onOpenStorage={() => onGo('storage')} />
    case 'tools':
      return <ToolsPanel onOpenSetup={() => onGo('setup')} />
    case 'diagnostics':
      return <DiagnosticsPanel />
    case 'about':
      return <AboutPanel />
  }
}
