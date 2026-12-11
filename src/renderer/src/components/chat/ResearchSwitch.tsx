import type { ReactNode } from 'react'
import { Switch } from '@astryxdesign/core/Switch'
import { useAppSettings } from '../../lib/sessions/use-app-settings'

/**
 * Spec 059 AC-5: the composer's research switch, the same app setting as Settings → Web research
 * (`settings:update { researchEnabled }`). Hidden until the settings have loaded.
 */
export function ResearchSwitch(): ReactNode {
  const { settings, isSaving, update } = useAppSettings()
  if (!settings) return null
  return (
    <Switch
      label="Web research"
      size="sm"
      value={settings.researchEnabled}
      isDisabled={isSaving}
      onChange={(on) => void update({ researchEnabled: on })}
    />
  )
}
