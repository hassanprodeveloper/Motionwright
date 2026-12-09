import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ClaudeStatus } from '@shared/claude'
import { readinessView } from '../lib/readiness-view'
import type { useClaudeStatus } from '../lib/use-claude-status'
import { StatusIndicator } from './StatusIndicator'

type Claude = ReturnType<typeof useClaudeStatus>
type Props = { claude: Claude; onContinue: () => void }

function Fallback({ status, claude }: { status: ClaudeStatus; claude: Claude }) {
  const view = readinessView(status.state)
  const command = view.fallbackCommand ?? claude.installCommand
  if (view.fallbackSteps.length === 0) return null
  return (
    <Stack gap={2}>
      <Text weight="semibold">
        {claude.didntWork
          ? 'That did not work. Do it in Terminal:'
          : 'Or do it yourself in Terminal:'}
      </Text>
      {view.fallbackSteps.map((step) => (
        <Text key={step} type="supporting">
          {step}
        </Text>
      ))}
      {command && <Text type="code">{command}</Text>}
      <Stack direction="horizontal" gap={2}>
        <Button label="Open Terminal" onClick={claude.openTerminal} />
        {command && (
          <Button
            label="Copy command"
            onClick={() => void navigator.clipboard.writeText(command)}
          />
        )}
      </Stack>
    </Stack>
  )
}

export function ReadinessScreen({ claude, onContinue }: Props) {
  const [isConfirming, setIsConfirming] = useState(false)
  const { status, isBusy } = claude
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
          {isConfirming && claude.installCommand && (
            <Text type="supporting">
              This runs Anthropic’s official installer on your computer (no administrator needed):{' '}
              {claude.installCommand}
            </Text>
          )}
          {isBusy && (
            <Text type="supporting">
              Working… this can take a few minutes and shows no progress.
            </Text>
          )}
          <Stack direction="horizontal" gap={2}>
            {view.canContinue && <Button label="Continue" variant="primary" onClick={onContinue} />}
            {view.canInstall && !isConfirming && claude.installCommand && (
              <Button
                label={status.state === 'broken' ? 'Reinstall Claude' : 'Install Claude'}
                variant="primary"
                onClick={() => setIsConfirming(true)}
              />
            )}
            {view.canInstall && isConfirming && (
              <Button
                label="Run installer"
                variant="primary"
                isLoading={isBusy}
                onClick={() => {
                  setIsConfirming(false)
                  void claude.install()
                }}
              />
            )}
            {view.canUpdate && (
              <Button
                label="Update Claude"
                variant="primary"
                isLoading={isBusy}
                onClick={() => void claude.update()}
              />
            )}
            {view.canSignIn && (
              <Button
                label="Sign in"
                variant="primary"
                isLoading={isBusy}
                onClick={() => void claude.signIn()}
              />
            )}
            <Button label="Re-check" isDisabled={isBusy} onClick={() => void claude.recheck()} />
          </Stack>
          <Fallback status={status} claude={claude} />
        </Stack>
      </Card>
    </Stack>
  )
}
