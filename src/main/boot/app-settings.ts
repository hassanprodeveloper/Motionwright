import { AppSettings, AppSettingsPatch } from '@shared/ipc/harness/contract-app'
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
  let snapshot: AppSettings = AppSettings.parse({})
  const listeners = new Set<(settings: AppSettings) => void>()
  let chain: Promise<unknown> = Promise.resolve()

  const load = async (): Promise<AppSettings> => {
    snapshot = AppSettings.parse(await backend.read())
    return snapshot
  }

  return {
    load,
    current: () => snapshot,
    get: load,
    update: (patch) => {
      const run = chain.then(async () => {
        const parsed = AppSettingsPatch.safeParse(patch)
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Invalid settings.')
        const current = await backend.read()
        const { dictation, ...rest } = parsed.data
        const next = AppSettings.parse({
          ...current,
          ...rest,
          dictation: { ...current.dictation, ...dictation },
        })
        await backend.write(next)
        snapshot = next
        for (const l of listeners) l(next)
        return next
      })
      chain = run.catch(() => undefined)
      return run
    },
    onChange: (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

/**
 * P1-11: `researchEnabled` ↔ `research.enabled`, `maxConcurrentTurns` ↔ `turns.maxConcurrent`,
 * `voicePackSkipped` ↔ `voicePack.skipped` in settings.json.
 */
export function settingsBackend(store: SettingsStore): SettingsBackend {
  return {
    read: async () => {
      const s = await store.load()
      return {
        researchEnabled: s.research.enabled,
        maxConcurrentTurns: s.turns.maxConcurrent,
        voicePackSkipped: s.voicePack.skipped,
        dictation: s.dictation,
        memory: s.memory,
        continueAfterBreak: s.continueAfterBreak,
      }
    },
    write: async (next) => {
      await store.update((s) => ({
        ...s,
        research: { ...s.research, enabled: next.researchEnabled },
        turns: { ...s.turns, maxConcurrent: next.maxConcurrentTurns },
        voicePack: { ...s.voicePack, skipped: next.voicePackSkipped },
        dictation: next.dictation,
        memory: next.memory,
        continueAfterBreak: next.continueAfterBreak,
      }))
    },
  }
}
