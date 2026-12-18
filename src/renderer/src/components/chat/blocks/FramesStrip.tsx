import type { ReactNode } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'

type Props = { block: Extract<ChatBlock, { type: 'frames' }> }

const THUMB = 'calc(var(--spacing-10) * 4)'

/** Spec 062 S2: the frames or images the agent shows while work runs, in a wrapping strip with a caption. */
export function FramesStrip({ block }: Props): ReactNode {
  return (
    <Card variant="muted">
      <Stack gap={2}>
        <Text weight="semibold">{block.title}</Text>
        {block.caption && <Text type="supporting">{block.caption}</Text>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
          {block.items.map((item, i) => (
            <figure key={`${item.url}-${String(i)}`} style={{ margin: 0 }}>
              <img
                src={item.url}
                alt={item.label ?? `${block.title} ${String(i + 1)}`}
                loading="lazy"
                style={{
                  width: THUMB,
                  height: 'auto',
                  display: 'block',
                  borderRadius: 'var(--radius-md)',
                }}
              />
              {item.label && (
                <Text type="supporting" size="xsm">
                  {item.label}
                </Text>
              )}
            </figure>
          ))}
        </div>
      </Stack>
    </Card>
  )
}
