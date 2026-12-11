import type { SettingsPanelId } from './settings-view'

const EVENT = 'mw:open-settings'

/** Asks the app shell to open Settings on `panel` (Orca's `openSettingsTarget({ pane: 'voice' })`). */
export function requestSettingsPanel(panel: SettingsPanelId): void {
  window.dispatchEvent(new CustomEvent<SettingsPanelId>(EVENT, { detail: panel }))
}

/** The shell's side: called with the requested panel; returns the unsubscribe. */
export function onSettingsPanelRequest(listener: (panel: SettingsPanelId) => void): () => void {
  const handle = (event: Event): void => {
    if (event instanceof CustomEvent && typeof event.detail === 'string')
      listener(event.detail as SettingsPanelId)
  }
  window.addEventListener(EVENT, handle)
  return () => window.removeEventListener(EVENT, handle)
}
