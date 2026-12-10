import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { engineView } from '../lib/sessions/settings-view'
import type { EngineHook } from '../lib/sessions/use-engine'
import { EngineSetupCard } from './shell/EngineSetupCard'

type Props = { engine: EngineHook; onContinue: () => void }

/** First-run gate on W1's `engine:*` (spec 050 AC-49): Continue only when the engine is ready. */
export function ReadinessScreen({ engine, onContinue }: Props) {
  const view = engineView(engine.status)
  return (
    <Stack padding={8} gap={4}>
      <Heading level={1}>Welcome to Motionwright</Heading>
      <div style={{ maxWidth: 560 }}>
        <Stack gap={3}>
          <EngineSetupCard
            status={engine.status}
            isBusy={engine.isBusy}
            onAction={(a) => void engine.act(a)}
            installCommand={engine.installCommand}
          />
          {engine.isBusy && (
            <Text type="supporting">
              Working… this can take a few minutes and shows no progress.
            </Text>
          )}
          {engine.didntWork && (
            <Text type="supporting">
              That did not change anything. Open a terminal, run the command, then press Re-check.
            </Text>
          )}
          {engine.error && <Text type="supporting">{engine.error}</Text>}
          <Stack direction="horizontal" gap={2}>
            {view.isReady && <Button label="Continue" variant="primary" onClick={onContinue} />}
            {!view.isReady && <Button label="Open Terminal" onClick={engine.openTerminal} />}
          </Stack>
        </Stack>
      </div>
    </Stack>
  )
}
