import { useCallback } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { invoke } from '../../lib/ipc'
import { useLoad } from '../../lib/use-load'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

/** Data folder (Show in Finder) and a link to the Storage page (its usage view is rebuilt by W7). */
export function StoragePanel({ onOpenStorage }: { onOpenStorage: () => void }) {
  const load = useCallback(async () => (await invoke('app:dataFolder')).path, [])
  const { data, isLoaded, error, retry } = useLoad(load, null)
  if (error) return <ErrorState message={error} onRetry={() => void retry()} />
  if (!isLoaded || !data) return <LoadingState rows={2} rowHeight={64} />
  return (
    <SettingsCard title="Data folder">
      <SettingsRow
        title="Where your work lives"
        description={<Text type="code">{data}</Text>}
        control={
          <Button label="Show in Finder" onClick={() => void invoke('app:revealDataFolder')} />
        }
      />
      <SettingsRow
        title="Space"
        description="Storage use per session is not built yet."
        control={<Button label="Open Storage" onClick={onOpenStorage} />}
      />
    </SettingsCard>
  )
}
