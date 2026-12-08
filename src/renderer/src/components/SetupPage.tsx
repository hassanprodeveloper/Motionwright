import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { formatBytes } from '../lib/modules-view'
import { useModules } from '../lib/use-modules'
import { ModuleRow } from './ModuleRow'

export function SetupPage() {
  const { modules, machine, install, repair, cancel, recheckAll, installRequired } = useModules()
  const needsInstall = modules.some((m) => m.required && m.state === 'missing')
  return (
    <Stack gap={4}>
      <Heading level={1}>Setup</Heading>
      <Text type="supporting">
        First run, and any time something needs repair. Everything is re-checked at launch.
      </Text>
      <Card>
        <Stack gap={1}>
          <Heading level={2}>Your machine</Heading>
          {machine ? (
            <Text>
              {machine.os} {machine.arch} · {formatBytes(machine.ramBytes)} memory ·{' '}
              {formatBytes(machine.freeDiskBytes)} free disk{machine.gpu ? ` · ${machine.gpu}` : ''}
            </Text>
          ) : (
            <Text type="supporting">Checking…</Text>
          )}
        </Stack>
      </Card>
      <Card>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2}>
            <Heading level={2}>Tools</Heading>
            {needsInstall && (
              <Button
                label="Install required tools"
                variant="primary"
                onClick={() => void installRequired()}
              />
            )}
            <Button label="Re-check all" onClick={recheckAll} />
          </Stack>
          {modules.map((m) => (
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
    </Stack>
  )
}
