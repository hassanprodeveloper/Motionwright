import type { AppSettings, AppSettingsPatch } from '@shared/ipc/harness/contract-app'
import { notImplemented } from '../harness/not-implemented'
import type { SettingsStore } from '../settings/store'

/**
 * Where the settings are saved. At cutover it adapts `src/main/settings/store.ts`
 * (`research.enabled`, new `turns.maxConcurrent`), see spec 050 task P1-12.
 */
export type SettingsBackend = {
  read: () => Promise<AppSettings>
  write: (next: AppSettings) => Promise<void>
}

export type AppSettingsService = {
  get: () => Promise<AppSettings>
  /** AC-30: validates with AppSettingsPatch, saves, then tells listeners (the TurnRunner reads the new limit). */
  update: (patch: AppSettingsPatch) => Promise<AppSettings>
  onChange: (listener: (settings: AppSettings) => void) => () => void
}

export function createAppSettings(backend: SettingsBackend): AppSettingsService {
  const todo = (what: string) => (): never => notImplemented(`appSettings.${what}`)
  void backend
  return { get: todo('get'), update: todo('update'), onChange: todo('onChange') }
}

/** P1-9: `researchEnabled` ↔ `research.enabled`, `maxConcurrentTurns` ↔ `turns.maxConcurrent` in settings.json. */
export function settingsBackend(store: SettingsStore): SettingsBackend {
  const todo = (what: string) => (): never => notImplemented(`settingsBackend.${what}`)
  void store
  return { read: todo('read'), write: todo('write') }
}
