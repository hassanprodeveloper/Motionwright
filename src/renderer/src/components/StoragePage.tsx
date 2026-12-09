import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ModuleView } from '@shared/modules'
import { formatSize, freesLabel } from '../lib/storage-view'
import { bulkSummary, treeRows } from '../lib/storage-tree-view'
import { trashAsk } from '../lib/storage-bulk-view'
import { invoke } from '../lib/ipc'
import { useModules } from '../lib/use-modules'
import { useStorage } from '../lib/use-storage'
import { useVoiceover } from '../lib/use-voiceover'
import { ClearHistoryDialog } from './ClearHistoryDialog'
import type { FreeSpaceAsk } from './ClearHistoryDialog'
import { ExportCard } from './ExportCard'
import { LowDiskBanner } from './LowDiskBanner'
import { StorageGenerations } from './StorageGenerations'
import { StorageModules } from './StorageModules'
import { StorageTrash } from './StorageTrash'
import { StorageUsageCard } from './StorageUsageCard'
import { VoiceoverPanel } from './VoiceoverPanel'
import { PageHeader } from './PageHeader'
import { ErrorState } from './states/ErrorState'
import { LoadingState } from './states/LoadingState'

/** Storage (ADR 0009): what uses the disk, and how to free it. */
export function StoragePage() {
  const storage = useStorage()
  const mods = useModules()
  const voice = useVoiceover()
  const [ask, setAsk] = useState<FreeSpaceAsk | null>(null)
  const { usage } = storage
  const frees = (bytes: number) => `Free ${formatSize(bytes)}`

  const clearHistory = async (ids: string[] | 'all') => {
    const preview = await storage.previewHistory(ids)
    setAsk({
      title: 'Clear version history',
      summary: freesLabel(preview),
      note: 'The current version of each video stays. Older versions are deleted for good and cannot be undone.',
      confirmLabel: frees(preview.bytes),
      run: () => storage.clearHistory(ids),
    })
  }
  const clearCaches = async () => {
    const { bytes } = await storage.previewCaches()
    setAsk({
      title: 'Clear working files',
      summary: bytes === 0 ? 'Nothing to clear' : `Frees ${formatSize(bytes)}`,
      note: 'Thumbnails and leftover render files are rebuilt when needed. Your videos are not touched.',
      confirmLabel: frees(bytes),
      run: () => storage.clearCaches(),
    })
  }
  const emptyTrash = async (id?: string) => {
    const { bytes } = await storage.previewEmpty(id)
    setAsk({
      title: id ? 'Delete from trash' : 'Empty trash',
      summary: `Frees ${formatSize(bytes)}`,
      note: 'Deleted for good. This cannot be undone.',
      confirmLabel: frees(bytes),
      run: () => storage.empty(id),
    })
  }
  const trashVideos = (ids: string[]) => {
    const { count, bytes } = bulkSummary(treeRows(usage?.generations ?? []), new Set(ids))
    setAsk(
      trashAsk(count, bytes, async () => {
        for (const id of ids) await invoke('gallery:delete', { id })
        await storage.reload()
      }),
    )
  }
  const exportVideos = async (ids: string[]) => {
    for (const id of ids) await invoke('gallery:export', { id }).catch(() => undefined)
  }
  const removeModule = (m: ModuleView) =>
    setAsk({
      title: `Remove ${m.name}`,
      summary: `Frees ${formatSize(usage?.modules.find((u) => u.id === m.id)?.bytes ?? 0)}`,
      note: `${m.purpose.replace(/\.?$/, '.')} You can install it again from here or from Setup.`,
      confirmLabel: 'Remove',
      run: async () => {
        await mods.remove(m.id)
        await storage.reload()
      },
    })

  return (
    <Stack gap={4}>
      <PageHeader
        title="Storage"
        actions={<Button label="Refresh" onClick={() => void storage.reload()} />}
      />
      {storage.error && <ErrorState message={storage.error} onRetry={() => void storage.retry()} />}
      {!usage && !storage.error && <LoadingState rows={4} />}
      {usage && (
        <>
          <LowDiskBanner freeBytes={usage.freeBytes} />
          <StorageUsageCard usage={usage} />
          <StorageGenerations
            generations={usage.generations}
            onClear={(ids) => void clearHistory(ids)}
            onTrash={trashVideos}
            onExport={(ids) => void exportVideos(ids)}
            onRevoice={(ids) => void voice.run(ids)}
            revoiceable={new Set(voice.videos.filter((x) => x.eligible).map((x) => x.id))}
            isRevoicing={voice.isRunning}
          />
          <VoiceoverPanel v={voice} />
          <Card>
            <Stack gap={2}>
              <Heading level={2}>Working files</Heading>
              <Text type="supporting">Thumbnails and leftovers of renders. Safe to clear.</Text>
              <Button label="Clear working files" onClick={() => void clearCaches()} />
            </Stack>
          </Card>
          <StorageTrash
            items={storage.trash}
            onRestore={(id) => void storage.restore(id).catch(() => undefined)}
            onEmpty={(id) => void emptyTrash(id)}
          />
          <StorageModules
            modules={mods.modules}
            sizes={Object.fromEntries(usage.modules.map((m) => [m.id, m.bytes]))}
            onRemove={removeModule}
            onInstall={mods.install}
          />
        </>
      )}
      <ExportCard
        progress={storage.progress}
        onExport={storage.exportAll}
        onCancel={() => void storage.cancelExport()}
      />
      <ClearHistoryDialog ask={ask} onClose={() => setAsk(null)} />
    </Stack>
  )
}
