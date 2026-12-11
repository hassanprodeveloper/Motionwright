import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import type { SettingsPanelId } from '../../lib/settings-view'
import type { Page } from '../../lib/nav-view'
import { useAppSettings } from '../../lib/sessions/use-app-settings'
import type { EngineHook } from '../../lib/sessions/use-engine'
import { EngineSetupCard } from '../shell/EngineSetupCard'
import { GeneralSettings } from '../shell/GeneralSettings'
import { AboutPanel } from './AboutPanel'
import { DiagnosticsPanel } from './DiagnosticsPanel'
import { StoragePanel } from './StoragePanel'
import { ToolsPanel } from './ToolsPanel'
import { VoicePanel } from './voice/VoicePanel'

type Props = {
  panel: SettingsPanelId
  engine: EngineHook
  /** Leaves the dialog and opens a page (Storage, Setup). */
  onGo: (page: Page) => void
}

/** AC-48: research switch and turns at once, saved with `settings:update`. */
function GeneralBody(): ReactNode {
  const { settings, isSaving, error, update } = useAppSettings()
  if (!settings) return <Text type="supporting">{error ?? 'Loading…'}</Text>
  return (
    <>
      <GeneralSettings settings={settings} isSaving={isSaving} onChange={(p) => void update(p)} />
      {error && <Text type="supporting">{error}</Text>}
    </>
  )
}

/** The one switch from panel id to panel content (General and Claude run on the harness, spec 050). */
export function SettingsPanelBody({ panel, engine, onGo }: Props): ReactNode {
  switch (panel) {
    case 'general':
      return <GeneralBody />
    case 'voice':
      return <VoicePanel />
    case 'claude':
      return (
        <EngineSetupCard
          status={engine.status}
          isBusy={engine.isBusy}
          onAction={(a) => void engine.act(a)}
          installCommand={engine.installCommand}
        />
      )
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
