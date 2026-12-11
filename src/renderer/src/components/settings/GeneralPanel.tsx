import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

/** Placeholder until W4's GeneralSettings (spec 050 AC-48) replaces this panel. */
export function GeneralPanel() {
  return (
    <SettingsCard title="Assistant">
      <SettingsRow title="Web research and turns at once" description="Not built yet." />
    </SettingsCard>
  )
}
