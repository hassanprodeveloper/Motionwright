import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { CollectionSummary } from '@shared/collection'
import { collectionSubtitle } from '../../lib/home-view'
import { screenState } from '../../lib/screen-state'
import { DataState } from '../states/DataState'
import type { Load } from './load'

const SHOWN = 4

type Props = { collections: Load<readonly CollectionSummary[]>; onOpenAll: () => void }

/** The first collections; "All" opens the Collections page. */
export function CollectionsList({ collections, onOpenAll }: Props) {
  const shown = collections.data.slice(0, SHOWN)
  return (
    <Stack gap={3}>
      <Stack direction="horizontal" hAlign="between" vAlign="center">
        <Heading level={2}>Collections</Heading>
        <Button label="All" size="sm" onClick={onOpenAll} />
      </Stack>
      <DataState
        state={screenState({
          isLoaded: collections.isLoaded,
          error: collections.error,
          count: shown.length,
        })}
        error={collections.error}
        onRetry={collections.retry}
        rows={2}
        empty={{
          title: 'No collections yet',
          description: 'A collection keeps a series on the same look.',
          actions: <Button label="Create one" onClick={onOpenAll} />,
          isCompact: true,
        }}
      >
        <Card>
          <Stack gap={3}>
            {shown.map((c) => (
              <Stack key={c.id} direction="horizontal" hAlign="between" vAlign="center" gap={3}>
                <Stack gap={0.5}>
                  <Text weight="semibold">{c.name}</Text>
                  <Text type="supporting" size="sm">
                    {collectionSubtitle(c)}
                  </Text>
                </Stack>
                <Badge label={c.destinationLabel} />
              </Stack>
            ))}
          </Stack>
        </Card>
      </DataState>
    </Stack>
  )
}
