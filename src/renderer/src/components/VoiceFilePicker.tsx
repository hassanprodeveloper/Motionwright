import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { CLIP_HINT, fileNameOf } from '../lib/own-voice-form'

type Props = { path: string | undefined; onChoose: () => void }

/** The "choose a file" half of the Add voice panel. */
export function VoiceFilePicker({ path, onChoose }: Props) {
  return (
    <Stack gap={4}>
      <Text type="supporting">{CLIP_HINT}</Text>
      <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
        <Button label={path ? 'Choose another file' : 'Choose a file'} onClick={onChoose} />
        {path && <Text size="sm">{fileNameOf(path)}</Text>}
      </Stack>
    </Stack>
  )
}
