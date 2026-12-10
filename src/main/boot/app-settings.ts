import type { AppSettings, AppSettingsPatch } from '@shared/ipc/harness/contract-app'
import { notImplemented } from '../harness/not-implemented'
import type { SettingsStore } from '../settings/store'

/**
 * Where the settings are saved. Production adapts `src/main/settings/store.ts`
 * (`research.enabled`, `voicePack.skipped`, new `turns.maxConcurrent`), see spec 050 task P1-11 (Phase 0 keeps that store).
 */
export type SettingsBackend = {
  read: () => Promise<AppSettings>
  write: (next: AppSettings) => Promise<void>
}

export type AppSettingsService = {
  /** Reads the backend once at boot and fills the snapshot. */
  load: () => Promise<AppSettings>
  /** Sync snapshot: defaults before `load`, then the last loaded or updated value (W1 reads the turn limit here). */
  current: () => AppSettings
  get: () => Promise<AppSettings>
  /**
   * AC-30: validates with AppSettingsPatch (out of range → TURNS_RANGE_MESSAGE), saves, then tells
   * listeners (the TurnRunner reads the new limit).
   */
  update: (patch: AppSettingsPatch) => Promise<AppSettings>
  onChange: (listener: (settings: AppSettings) => void) => () => void
}

export function createAppSettings(backend: SettingsBackend): AppSettingsService {
  const todo = (what: string) => (): never => notImplemented(`appSettings.${what}`)
  void backend
  return {
    load: todo('load'),
    current: todo('current'),
    get: todo('get'),
    update: todo('update'),
    onChange: todo('onChange'),
  }
}

/**
 * P1-11: `researchEnabled` ↔ `research.enabled`, `maxConcurrentTurns` ↔ `turns.maxConcurrent`,
 * `voicePackSkipped` ↔ `voicePack.skipped` in settings.json.
 */
export function settingsBackend(store: SettingsStore): SettingsBackend {
  const todo = (what: string) => (): never => notImplemented(`settingsBackend.${what}`)
  void store
  return { read: todo('read'), write: todo('write') }
}
