import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ResearchBlock as Block } from '@shared/research'
import { NOTICE_TEXT } from '../../lib/research-view'
import { CardShell } from './CardShell'
import { StepCalls } from './StepCalls'

type Props = { block: Block; generationId: string; onTurnOff: () => void }

/** One web search or page read as a tool-call row, with the first-use privacy notice above it. */
export function ResearchBlock({ block, generationId, onTurnOff }: Props) {
  return (
    <Stack gap={2}>
      {block.notice && (
        <CardShell
          eyebrow="Web research"
          tone="muted"
          actions={<Button label="Turn off for this video" size="sm" onClick={onTurnOff} />}
        >
          <Text type="supporting">{NOTICE_TEXT}</Text>
        </CardShell>
      )}
      <StepCalls steps={[block]} generationId={generationId} />
    </Stack>
  )
}
