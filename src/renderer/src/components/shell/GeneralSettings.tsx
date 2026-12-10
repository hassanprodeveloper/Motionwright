import type { ReactNode } from 'react'
import type { AppSettings, AppSettingsPatch } from '@shared/ipc/harness/contract-app'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  settings: AppSettings
  onChange: (patch: AppSettingsPatch) => void
  isSaving?: boolean
}

/**
 * AC-48: the Settings dialog's General panel (replaces the old GeneralPanel): a "Web research" switch
 * and a "Turns at once" selector (`turnOptions`) with the help line "How many chats the agent works on
 * at the same time. More uses more of your plan's limits." Each change calls `onChange` with one key
 * (`settings:update`).
 */
export function GeneralSettings(props: Props): ReactNode {
  return notImplemented(`GeneralSettings(${props.settings.maxConcurrentTurns})`)
}
