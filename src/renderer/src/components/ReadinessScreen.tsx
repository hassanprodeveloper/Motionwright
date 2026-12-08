import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ClaudeStatus } from '@shared/claude'
import { readinessView } from '../lib/readiness-view'
import { StatusIndicator } from './StatusIndicator'

type Props = {
  status: ClaudeStatus | null
  isBusy: boolean
  onRecheck: () => void
  onSignIn: () => void
  onContinue: () => void
}

export function ReadinessScreen({ status, isBusy, onRecheck, onSignIn, onContinue }: Props) {
  if (!status) return <Text>Checking Claude…</Text>
  const view = readinessView(status.state)
  return (
    <Stack padding={8} gap={4}>
      <Heading level={1}>Welcome to Motionwright</Heading>
      <Card maxWidth={560}>
        <Stack gap={3}>
          <StatusIndicator status={status} />
          <Heading level={2}>{view.title}</Heading>
          <Text>{view.explanation}</Text>
          {status.state === 'broken' && <Text type="supporting">{status.reason}</Text>}
          {view.steps.map((step) => (
            <Text key={step} type="supporting">
              {step}
            </Text>
          ))}
          <Stack direction="horizontal" gap={2}>
            {view.canContinue && <Button label="Continue" variant="primary" onClick={onContinue} />}
            {view.canSignIn && (
              <Button label="Sign in" variant="primary" isLoading={isBusy} onClick={onSignIn} />
            )}
            <Button label="Re-check" isDisabled={isBusy} onClick={onRecheck} />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  )
}
