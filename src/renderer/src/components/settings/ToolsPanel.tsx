import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/VStack'
import { useModules } from '../../lib/use-modules'
import { ModuleRow } from '../ModuleRow'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

/** Tool health rows (the Setup page's own row component) and a link to Setup. */
export function ToolsPanel({ onOpenSetup }: { onOpenSetup: () => void }) {
  const { modules, error, retry, install, repair, cancel } = useModules()
  if (error) return <ErrorState message={error} onRetry={() => void retry()} />
  if (modules.length === 0) return <LoadingState rows={3} rowHeight={72} />
  return (
    <>
      <SettingsCard title="Health">
        {modules.map((m) => (
          <VStack key={m.id} padding={4}>
            <ModuleRow module={m} onInstall={install} onRepair={repair} onCancel={cancel} />
          </VStack>
        ))}
      </SettingsCard>
      <SettingsCard>
        <SettingsRow
          title="Install, repair and re-check"
          description="The Setup page has the machine summary and every tool action."
          control={<Button label="Open Setup" onClick={onOpenSetup} />}
        />
      </SettingsCard>
    </>
  )
}
