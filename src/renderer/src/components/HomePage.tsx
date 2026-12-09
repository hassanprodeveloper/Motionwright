import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { DESTINATIONS } from '@shared/generation'
import { kindLabel } from '../lib/start-view'
import { useFreeDisk } from '../lib/use-free-disk'
import { useGenerations } from '../lib/use-generations'
import { LowDiskBanner } from './LowDiskBanner'
import { StartDialog } from './StartDialog'

type Props = { onOpen: (id: string) => void; onOpenStorage: () => void }

export function HomePage({ onOpen, onOpenStorage }: Props) {
  const { generations, create } = useGenerations()
  const freeBytes = useFreeDisk()
  const [isStarting, setStarting] = useState(false)
  const label = (id: string) => DESTINATIONS.find((d) => d.id === id)?.label ?? id
  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3}>
        <Heading level={1}>Home</Heading>
        <Button label="New generation" variant="primary" onClick={() => setStarting(true)} />
      </Stack>
      <LowDiskBanner freeBytes={freeBytes} onOpenStorage={onOpenStorage} />
      {generations.length === 0 && (
        <Text type="supporting">Nothing yet. Start a generation to begin.</Text>
      )}
      {generations.map((g) => (
        <Card key={g.id}>
          <Stack direction="horizontal" gap={3}>
            <Stack gap={1}>
              <Heading level={3}>{g.title}</Heading>
              <Text type="supporting">{label(g.destination)}</Text>
            </Stack>
            <Badge label={kindLabel(g.kind)} />
            <Button label="Open" onClick={() => onOpen(g.id)} />
          </Stack>
        </Card>
      ))}
      <StartDialog
        isOpen={isStarting}
        onClose={() => setStarting(false)}
        onCreate={(destination, designBrief) =>
          create(
            DESTINATIONS.find((d) => d.id === destination)!.kind,
            destination,
            undefined,
            designBrief,
          )
        }
        onCreated={(g) => onOpen(g.id)}
      />
    </Stack>
  )
}
