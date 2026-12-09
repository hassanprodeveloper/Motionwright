import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'

type Props = { text: string; onBackToCurrent: () => void; onRollBack: () => void }

/** Shown above an older version's preview: nothing changes until the user rolls back. */
export function PreviewBanner({ text, onBackToCurrent, onRollBack }: Props) {
  return (
    <Banner
      status="info"
      title={text}
      description="This is an older version. Nothing has changed."
      collapsible={false}
      endContent={
        <Stack direction="horizontal" gap={2}>
          <Button label="Back to current" onClick={onBackToCurrent} />
          <Button label="Roll back to this version" variant="primary" onClick={onRollBack} />
        </Stack>
      }
    />
  )
}
