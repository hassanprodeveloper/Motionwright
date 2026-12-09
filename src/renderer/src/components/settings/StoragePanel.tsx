import { useCallback } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { invoke } from '../../lib/ipc'
import { storageSummary } from '../../lib/settings-view'
import { useLoad } from '../../lib/use-load'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

/** Data folder (Show in Finder) and a usage summary that links to the Storage page. */
export function StoragePanel({ onOpenStorage }: { onOpenStorage: () => void }) {
  const load = useCallback(
    async () => ({
      folder: (await invoke('app:dataFolder')).path,
      usage: await invoke('storage:usage', {}),
    }),
    [],
  )
  const { data, isLoaded, error, retry } = useLoad(load, null)
  if (error) return <ErrorState message={error} onRetry={() => void retry()} />
  if (!isLoaded || !data) return <LoadingState rows={3} rowHeight={64} />
  const sum = storageSummary(data.usage)
  return (
    <>
      <SettingsCard title="Data folder">
        <SettingsRow
          title="Where your work lives"
          description={<Text type="code">{data.folder}</Text>}
          control={
            <Button label="Show in Finder" onClick={() => void invoke('app:revealDataFolder')} />
          }
        />
      </SettingsCard>
      <SettingsCard title="Space">
        <SettingsRow
          title={`${sum.used} used`}
          description={`${sum.free} free on this disk · ${sum.generations} ${sum.generations === 1 ? 'generation' : 'generations'}`}
          control={<Button label="Open Storage" onClick={onOpenStorage} />}
        />
      </SettingsCard>
    </>
  )
}
