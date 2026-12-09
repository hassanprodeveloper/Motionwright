import type { SettingsStore } from '../../settings/store'
import type { IpcHandlers } from '../register'

/** The Settings page switch for a platform assistant (spec 017). */
export const platformHandlers = ({
  settings,
}: {
  settings: SettingsStore
}): Pick<IpcHandlers, 'settings:setPlatform'> => ({
  'settings:setPlatform': ({ enabled }) =>
    settings.update((s) => ({ ...s, platforms: { ...s.platforms, youtube: { enabled } } })),
})
