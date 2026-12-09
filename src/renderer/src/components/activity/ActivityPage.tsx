import { useState } from 'react'
import { BottomSheet } from '@astryxdesign/core/BottomSheet'
import { Text } from '@astryxdesign/core/Text'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Layout, LayoutContent, LayoutPanel } from '@astryxdesign/core/Layout'
import { ResizeHandle, useResizable } from '@astryxdesign/core/Resizable'
import { VStack } from '@astryxdesign/core/VStack'
import { filterRuns, runCounts } from '../../lib/runs-view'
import type { KindFilter, StatusFilter } from '../../lib/runs-view'
import { screenState } from '../../lib/screen-state'
import { useActivity } from '../../lib/use-activity'
import { useNow } from '../../lib/use-now'
import { useRunActions } from '../../lib/use-run-actions'
import { DataState } from '../states/DataState'
import { ActivityHeader } from './ActivityHeader'
import { ActivityInspector } from './ActivityInspector'
import { ActivityRows } from './ActivityRows'

/**
 * Renders and agent work across all generations, after the incident-console template
 * (MIT, Meta Platforms; ADR 0018): filters, grouped rows, a resizable inspector, a sheet when narrow.
 */
export function ActivityPage({ onOpenChat }: { onOpenChat: (id: string) => void }) {
  const { runs, isLoaded, error, retry, reload } = useActivity()
  const [status, setStatus] = useState<StatusFilter>('all')
  const [kind, setKind] = useState<KindFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const isNarrow = useMediaQuery('(max-width: 1024px)')
  const panel = useResizable({
    defaultSize: 380,
    minSize: 320,
    maxSize: 520,
    autoSaveId: 'mw-activity',
  })
  const now = useNow(1000)
  const actions = useRunActions(onOpenChat, reload)

  const visible = filterRuns(runs, status, kind)
  const selected = runs.find((r) => r.id === selectedId) ?? null
  const inspector = selected && <ActivityInspector run={selected} now={now} {...actions} />

  return (
    <div style={{ height: 'calc(100dvh - 7rem)', minHeight: '24rem' }}>
      <Layout
        height="fill"
        header={
          <ActivityHeader
            counts={runCounts(runs)}
            status={status}
            kind={kind}
            onStatus={setStatus}
            onKind={setKind}
          />
        }
        content={
          <LayoutContent role="main" padding={0}>
            <VStack gap={0} paddingBlock={2}>
              <DataState
                state={screenState({ isLoaded, error, count: visible.length })}
                error={error}
                onRetry={() => void retry()}
                empty={{
                  title: runs.length === 0 ? 'No activity yet' : 'No matching runs',
                  description:
                    runs.length === 0
                      ? 'Renders and agent work from your generations show up here.'
                      : 'Change the filters to see more.',
                  isCompact: true,
                }}
              >
                <ActivityRows
                  runs={visible}
                  selectedId={selected?.id ?? null}
                  now={now}
                  onSelect={(id) => {
                    setSelectedId(id)
                    if (isNarrow) setIsSheetOpen(true)
                  }}
                />
              </DataState>
            </VStack>
            {isNarrow && selected && (
              <BottomSheet
                isOpen={isSheetOpen}
                onOpenChange={setIsSheetOpen}
                label={selected.generationTitle}
                padding={0}
              >
                {inspector}
              </BottomSheet>
            )}
          </LayoutContent>
        }
        end={
          isNarrow ? undefined : (
            <>
              <ResizeHandle
                direction="horizontal"
                hasDivider
                isAlwaysVisible={false}
                resizable={panel.props}
                label="Resize details"
              />
              <LayoutPanel width={panel.size} padding={0} role="complementary" label="Run details">
                {inspector ?? (
                  <VStack padding={4}>
                    <Text type="supporting" color="secondary">
                      Select a run to see its steps.
                    </Text>
                  </VStack>
                )}
              </LayoutPanel>
            </>
          )
        }
      />
    </div>
  )
}
