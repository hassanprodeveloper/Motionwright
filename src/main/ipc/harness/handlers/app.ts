import type { AppInfo } from '@shared/ipc/harness/contract-app'
import type { AppSettingsService } from '../../../boot/app-settings'
import type { HarnessHandlers } from '../register'

/** `info` comes from Electron's `app` in production and a constant in tests. */
export const appHandlers = (
  settings: AppSettingsService,
  info: () => AppInfo,
): Pick<HarnessHandlers, 'app:getInfo' | 'settings:get' | 'settings:update'> => ({
  'app:getInfo': () => info(),
  'settings:get': () => settings.get(),
  'settings:update': (patch) => settings.update(patch),
})
