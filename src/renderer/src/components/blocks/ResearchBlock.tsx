import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ResearchBlock as Block } from '@shared/research'
import { invoke } from '../../lib/ipc'
import { NOTICE_TEXT, researchHeading, researchStatus, sourceLabel } from '../../lib/research-view'

type Props = { block: Block; generationId: string; onTurnOff: () => void }

/** One web search or page read: what was asked, how it went and the sources, which open in the browser. */
export function ResearchBlock({ block, generationId, onTurnOff }: Props) {
  const sources =
    block.kind === 'page' && block.url
      ? [{ title: block.title ?? block.url, url: block.url }]
      : block.sources
  return (
    <Card variant="muted">
      <Stack gap={2}>
        {block.notice && (
          <Stack gap={2}>
            <Text type="supporting">{NOTICE_TEXT}</Text>
            <Stack direction="horizontal" gap={2}>
              <Button label="Turn off for this video" size="sm" onClick={onTurnOff} />
            </Stack>
          </Stack>
        )}
        <Text weight="medium">{researchHeading(block)}</Text>
        <Text type="supporting">{researchStatus(block)}</Text>
        {block.state === 'done' && (
          <Stack gap={1}>
            {sources.map((s) => (
              <Button
                key={s.url}
                label={sourceLabel(s)}
                variant="ghost"
                size="sm"
                onClick={() => void invoke('research:openSource', { id: generationId, url: s.url })}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
