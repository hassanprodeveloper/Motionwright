import { Switch } from '@astryxdesign/core/Switch'
import { youtubeHelpText } from '../../lib/platform-view'
import { settingsPrivacyText } from '../../lib/research-view'
import { useYoutubeHelp } from '../../lib/use-platform'
import { useSettings } from '../../lib/use-research'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

/** The two app-wide switches that persist today (web research, YouTube help). */
export function GeneralPanel() {
  const { settings, setResearch } = useSettings()
  const isOn = settings?.research.enabled ?? true
  const youtube = useYoutubeHelp()
  return (
    <SettingsCard title="Assistant">
      <SettingsRow
        title="Web research"
        description={`${settingsPrivacyText(isOn)} The change applies to the next search, also in open chats.`}
        control={
          <Switch
            label="Web research"
            isLabelHidden
            value={isOn}
            isDisabled={!settings}
            changeAction={setResearch}
          />
        }
      />
      <SettingsRow
        title="YouTube help"
        description={youtubeHelpText(youtube.isOn)}
        control={
          <Switch
            label="YouTube help"
            isLabelHidden
            value={youtube.isOn}
            isDisabled={!youtube.isReady}
            changeAction={youtube.set}
          />
        }
      />
    </SettingsCard>
  )
}
