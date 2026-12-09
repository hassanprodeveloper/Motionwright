import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { DiagnosticsCard } from './DiagnosticsCard'
import { settingsPrivacyText } from '../lib/research-view'
import { youtubeHelpText } from '../lib/platform-view'
import { useYoutubeHelp } from '../lib/use-platform'
import { useSettings } from '../lib/use-research'
import { PageHeader } from './PageHeader'

export function SettingsPage() {
  const { settings, setResearch } = useSettings()
  const isOn = settings?.research.enabled ?? true
  const youtube = useYoutubeHelp()
  return (
    <Stack gap={4}>
      <PageHeader title="Settings" />
      <Card>
        <Stack gap={2}>
          <Heading level={2}>Web research</Heading>
          <Switch
            label="Let the assistant search the web and read pages"
            value={isOn}
            isDisabled={!settings}
            changeAction={setResearch}
          />
          <Text type="supporting">{settingsPrivacyText(isOn)}</Text>
          <Text type="supporting">The change applies to the next search, also in open chats.</Text>
        </Stack>
      </Card>
      <Card>
        <Stack gap={2}>
          <Heading level={2}>YouTube help</Heading>
          <Switch
            label="YouTube help"
            value={youtube.isOn}
            isDisabled={!youtube.isReady}
            changeAction={youtube.set}
          />
          <Text type="supporting">{youtubeHelpText(youtube.isOn)}</Text>
        </Stack>
      </Card>
      <DiagnosticsCard />
    </Stack>
  )
}
