import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { diskLevel, formatSize } from '../lib/storage-view'

type Props = { freeBytes: number | null; onOpenStorage?: () => void }

/** Under 5 GB free: a warning. Under 1 GB: an error. Nothing is shown otherwise (spec 016). */
export function LowDiskBanner({ freeBytes, onOpenStorage }: Props) {
  if (freeBytes === null) return null
  const level = diskLevel(freeBytes)
  if (level === 'ok') return null
  return (
    <Banner
      status={level}
      title={level === 'error' ? 'Almost no free disk space' : 'Free disk space is low'}
      description={`${formatSize(freeBytes)} left. Renders and downloads may fail. Free space on the Storage page.`}
      collapsible={false}
      endContent={onOpenStorage && <Button label="Open Storage" onClick={onOpenStorage} />}
    />
  )
}
