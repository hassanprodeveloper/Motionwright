import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { formatBytes } from '../lib/modules-view'
import { useEngine } from '../lib/sessions/use-engine'
import { useModules } from '../lib/use-modules'
import { useVoicePack } from '../lib/use-voice-pack'
import { voicePackView } from '../lib/voice-pack-view'
import { ModuleRow } from './ModuleRow'
import { PageHeader } from './PageHeader'
import { VoicePackCard } from './VoicePackCard'
import { EngineSetupCard } from './shell/EngineSetupCard'
import { ErrorState } from './states/ErrorState'
import { LoadingState } from './states/LoadingState'

/** Setup (spec 050 AC-49): the engine card on `engine:*`, the machine, the kept modules list and the voice pack. */
export function SetupPage() {
  const engine = useEngine()
  const { modules, machine, error, retry, install, repair, cancel, recheckAll, installRequired } =
    useModules()
  const needsInstall = modules.some((m) => m.required && m.state === 'missing')
  const pack = modules.find((m) => m.id === 'voice-pack')
  const voice = useVoicePack({
    install: () => install('voice-pack'),
    cancel: () => cancel('voice-pack'),
  })
  const packView = pack && voicePackView(pack, voice)
  const packCard = packView && <VoicePackCard view={packView} onAction={voice.act} />
  return (
    <Stack gap={4}>
      <PageHeader
        title="Setup"
        subtitle="First run, and any time something needs repair. Everything is re-checked at launch."
        actions={
          <>
            <Button label="Re-check all" onClick={recheckAll} />
            {needsInstall && (
              <Button
                label="Install required tools"
                variant="primary"
                onClick={() => void installRequired()}
              />
            )}
          </>
        }
      />
      <EngineSetupCard
        status={engine.status}
        isBusy={engine.isBusy}
        onAction={(a) => void engine.act(a)}
        installCommand={engine.installCommand}
      />
      {packView?.isProminent && packCard}
      <Card>
        <Stack gap={1}>
          <Heading level={2}>Your machine</Heading>
          {error && <ErrorState message={error} onRetry={() => void retry()} />}
          {!machine && !error && <LoadingState rows={1} rowHeight={24} />}
          {machine && (
            <Text>
              {machine.os} {machine.arch} · {formatBytes(machine.ramBytes)} memory ·{' '}
              {formatBytes(machine.freeDiskBytes)} free disk{machine.gpu ? ` · ${machine.gpu}` : ''}
            </Text>
          )}
        </Stack>
      </Card>
      <Card>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2}>
            <Heading level={2}>Tools</Heading>
          </Stack>
          {modules
            .filter((m) => m.id !== 'voice-pack')
            .map((m) => (
              <ModuleRow
                key={m.id}
                module={m}
                onInstall={install}
                onRepair={repair}
                onCancel={cancel}
              />
            ))}
        </Stack>
      </Card>
      {!packView?.isProminent && packCard}
    </Stack>
  )
}
