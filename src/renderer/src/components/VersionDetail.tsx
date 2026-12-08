import { useEffect, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VersionDetail as Detail } from '@shared/version'
import { settingsRows } from '../lib/versions-view'

type Props = {
  versionId: string
  /** Changes when the version's files change, for example when a draft becomes final. */
  stamp: string
  load: (versionId: string) => Promise<Detail>
}

/** The settings snapshot (kind and destination locked) and the files of one version. */
export function VersionDetail({ versionId, stamp, load }: Props) {
  const [loaded, setLoaded] = useState<{ versionId: string; detail: Detail } | null>(null)
  useEffect(() => {
    let isCurrent = true
    void load(versionId)
      .then((detail) => isCurrent && setLoaded({ versionId, detail }))
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [versionId, stamp, load])
  const detail = loaded?.versionId === versionId ? loaded.detail : null
  if (!detail) return <Text type="supporting">Loading details…</Text>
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
