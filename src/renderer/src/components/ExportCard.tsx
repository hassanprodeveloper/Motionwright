import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ExportProgress } from '@shared/storage'
import { exportLabel } from '../lib/storage-view'

type Props = {
  progress: ExportProgress | null
  onExport: () => Promise<unknown>
  onCancel: () => void
}

/** One zip of all videos, libraries and brand kits, saved where the user picks. */
export function ExportCard({ progress, onExport, onCancel }: Props) {
  const [isRunning, setRunning] = useState(false)
  const [error, setError] = useState('')
  const percent =
    progress && progress.totalFiles > 0 ? (progress.doneFiles / progress.totalFiles) * 100 : 0

  const start = async () => {
    setRunning(true)
    setError('')
    try {
      await onExport()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The export failed.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <Card>
      <Stack gap={3}>
        <Heading level={2}>Export all data</Heading>
        <Text type="supporting">
          Saves your videos, libraries and brand kits as one zip file for a backup or a move to
          another computer. Trash and downloaded tools are left out.
        </Text>
        <Stack direction="horizontal" gap={2}>
          <Button
            label="Export…"
            variant="primary"
            isLoading={isRunning}
            onClick={() => void start()}
          />
          {isRunning && <Button label="Cancel export" variant="ghost" onClick={onCancel} />}
        </Stack>
        {progress && (
          <>
            {isRunning && <ProgressBar label="Export progress" isLabelHidden value={percent} />}
            <Text type="supporting">{exportLabel(progress)}</Text>
          </>
        )}
        {error && <Text type="supporting">{error}</Text>}
      </Stack>
    </Card>
  )
}
