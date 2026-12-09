import { useEffect, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VersionDetail as Detail } from '@shared/version'
import { settingsRows } from '../lib/versions-view'
import { errorMessage } from '../lib/screen-state'
import { ErrorState } from './states/ErrorState'
import { LoadingState } from './states/LoadingState'

type Props = {
  versionId: string
  /** Changes when the version's files change, for example when a draft becomes final. */
  stamp: string
  load: (versionId: string) => Promise<Detail>
}

/** The settings snapshot (kind and destination locked) and the files of one version. */
export function VersionDetail({ versionId, stamp, load }: Props) {
  const [loaded, setLoaded] = useState<{ versionId: string; detail: Detail } | null>(null)
  const [failed, setFailed] = useState<{ versionId: string; message: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let isCurrent = true
    void load(versionId)
      .then((detail) => isCurrent && setLoaded({ versionId, detail }))
      .catch((e: unknown) => isCurrent && setFailed({ versionId, message: errorMessage(e) }))
    return () => {
      isCurrent = false
    }
  }, [versionId, stamp, load, attempt])
  const detail = loaded?.versionId === versionId ? loaded.detail : null
  if (!detail && failed?.versionId === versionId)
    return (
      <ErrorState
        title="Could not load the details"
        message={failed.message}
        onRetry={() => {
          setFailed(null)
          setAttempt((n) => n + 1)
        }}
      />
    )
  if (!detail) return <LoadingState rows={2} rowHeight={24} />
  return (
    <Stack gap={3}>
      <Text weight="medium">Settings</Text>
      <Stack gap={1}>
        {settingsRows(detail.settings, detail.audioNames).map((r) => (
          <Stack key={r.label} direction="horizontal" gap={2}>
            <Text type="supporting">{r.label}</Text>
            <Text>{r.value}</Text>
            {r.isLocked && <Badge label="Locked" />}
          </Stack>
        ))}
      </Stack>
      <Text weight="medium">Files</Text>
      <Stack gap={1}>
        {detail.files.map((f) => (
          <Text key={f} type="supporting">
            {f}
          </Text>
        ))}
      </Stack>
    </Stack>
  )
}
