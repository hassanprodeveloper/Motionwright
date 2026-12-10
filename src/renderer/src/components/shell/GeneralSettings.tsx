import type { ReactNode } from 'react'
import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'
import type { AppSettings, AppSettingsPatch } from '@shared/ipc/harness/contract-app'
import { turnOptions } from '../../lib/sessions/settings-view'
import { SettingsCard } from '../settings/SettingsCard'
import { SettingsRow } from '../settings/SettingsRow'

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
export function GeneralSettings({ settings, onChange, isSaving = false }: Props): ReactNode {
  const options = turnOptions().map((o) => ({ value: String(o.value), label: o.label }))
  return (
    <SettingsCard title="Assistant">
      <SettingsRow
        title="Web research"
        description="Lets the agent search the web and read pages. Searches go to the search service, never your files."
        control={
          <Switch
            label="Web research"
            isLabelHidden
            value={settings.researchEnabled}
            isDisabled={isSaving}
            onChange={(on) => onChange({ researchEnabled: on })}
          />
        }
      />
      <SettingsRow
        title="Turns at once"
        description="How many chats the agent works on at the same time. More uses more of your plan's limits."
        control={
          <Selector
            label="Turns at once"
            options={options}
            value={String(settings.maxConcurrentTurns)}
            onChange={(v) => v !== null && onChange({ maxConcurrentTurns: Number(v) })}
          />
        }
      />
    </SettingsCard>
  )
}
