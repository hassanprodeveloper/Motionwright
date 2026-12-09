import { Divider } from '@astryxdesign/core/Divider'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Stack } from '@astryxdesign/core/Stack'
import type { VersionDetail as Detail } from '@shared/version'
import type { Fact } from '../lib/detail-facts'
import { VersionDetail } from './VersionDetail'

type Props = {
  facts: Fact[]
  versionId: string
  stamp: string
  load: (versionId: string) => Promise<Detail>
}

/** The right rail of a generation: its facts, then the settings and files of the shown version. */
export function DetailRail({ facts, versionId, stamp, load }: Props) {
  return (
    <Stack gap={4}>
      <MetadataList title="Details">
        {facts.map((f) => (
          <MetadataListItem key={f.label} label={f.label}>
            {f.value}
          </MetadataListItem>
        ))}
      </MetadataList>
      <Divider />
      <VersionDetail versionId={versionId} stamp={stamp} load={load} />
    </Stack>
  )
}
