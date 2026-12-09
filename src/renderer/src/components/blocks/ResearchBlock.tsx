import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ResearchBlock as Block } from '@shared/research'
import { invoke } from '../../lib/ipc'
import { NOTICE_TEXT, researchRowLabel, researchStatus, sourceParts } from '../../lib/research-view'
import { CardShell } from './CardShell'

type Props = { block: Block; generationId: string; onTurnOff: () => void }

const truncate = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
} as const

/** One web search or page read as a compact row; the sources open on demand and go out through the safe path. */
export function ResearchBlock({ block, generationId, onTurnOff }: Props) {
  const [isOpen, setOpen] = useState(false)
  const sources =
    block.kind === 'page' && block.url
      ? [{ title: block.title ?? block.url, url: block.url }]
      : block.sources
  const canOpen = block.state === 'done' && sources.length > 0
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
      <Stack gap={1} align="start">
        <Button
          variant="ghost"
          size="sm"
          label={researchRowLabel(block)}
          isDisabled={!canOpen}
          aria-expanded={isOpen}
          icon={<Icon icon={isOpen ? 'chevronDown' : 'chevronRight'} />}
          onClick={() => setOpen((o) => !o)}
        />
        {block.state !== 'done' && <Text type="supporting">{researchStatus(block)}</Text>}
        {isOpen && canOpen && (
          <Stack gap={1} align="stretch">
            {sources.map((s) => {
              const { title, host } = sourceParts(s)
              return (
                <button
                  key={s.url}
                  type="button"
                  onClick={() =>
                    void invoke('research:openSource', { id: generationId, url: s.url })
                  }
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: 'var(--spacing-2)',
                    alignItems: 'baseline',
                    minWidth: 0,
                    paddingInline: 'var(--spacing-3)',
                  }}
                >
                  {title && (
                    <span style={truncate}>
                      <Text>{title}</Text>
                    </span>
                  )}
                  <span style={{ ...truncate, flexShrink: 0, maxWidth: '40%' }}>
                    <Text type="supporting">{host}</Text>
                  </span>
                </button>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Stack>
  )
}
