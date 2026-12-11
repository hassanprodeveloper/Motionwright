import { useCallback } from 'react'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { VOICE_SLOW_NOTICE, VOICE_WATERMARK_NOTICE } from '@shared/voice-notices'
import { invoke } from '../../lib/ipc'
import { useLoad } from '../../lib/use-load'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

const REPO = 'https://github.com/hassanprodeveloper/Motionwright'

/** App version and licences, from `app:getInfo` and the repository's own files. */
export function AboutPanel() {
  const load = useCallback(() => invoke('app:getInfo'), [])
  const { data, isLoaded, error, retry } = useLoad(load, null)
  if (error) return <ErrorState message={error} onRetry={() => void retry()} />
  if (!isLoaded || !data) return <LoadingState rows={3} rowHeight={64} />
  return (
    <>
      <SettingsCard title="Motionwright">
        <SettingsRow title="Version" control={<Text>{data.version}</Text>} />
        <SettingsRow title="Platform" control={<Text>{data.platform}</Text>} />
      </SettingsCard>
      <SettingsCard title="Voices">
        <SettingsRow
          title="Watermark"
          description={VOICE_WATERMARK_NOTICE}
          control={<Text>{VOICE_SLOW_NOTICE}</Text>}
        />
      </SettingsCard>
      <SettingsCard title="Licences">
        <SettingsRow
          title="Motionwright"
          description="Open source."
          control={
            <Link href={`${REPO}/blob/main/LICENSE`} isExternalLink>
              Apache-2.0
            </Link>
          }
        />
        <SettingsRow
          title="Third-party projects"
          description="Every open-source project the app uses, with its licence."
          control={
            <Link href={`${REPO}/blob/main/docs/THIRD-PARTY.md`} isExternalLink>
              Third-party licences
            </Link>
          }
        />
      </SettingsCard>
    </>
  )
}
