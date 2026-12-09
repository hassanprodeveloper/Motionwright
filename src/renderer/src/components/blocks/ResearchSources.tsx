import { Text } from '@astryxdesign/core/Text'
import type { ResearchBlock as Block } from '@shared/research'
import { invoke } from '../../lib/ipc'
import { sourceParts } from '../../lib/research-view'

const truncate = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
} as const

/** The sources of a finished search (or the one page read); each opens through the safe path in main. */
export function ResearchSources({ block, generationId }: { block: Block; generationId: string }) {
  const sources =
    block.kind === 'page' && block.url
      ? [{ title: block.title ?? block.url, url: block.url }]
      : block.sources
  if (sources.length === 0) return <Text type="supporting">No sources found.</Text>
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-1)' }}>
      {sources.map((s) => {
        const { title, host } = sourceParts(s)
        return (
          <button
            key={s.url}
            type="button"
            onClick={() => void invoke('research:openSource', { id: generationId, url: s.url })}
            style={{
              all: 'unset',
              cursor: 'pointer',
              display: 'flex',
              gap: 'var(--spacing-2)',
              alignItems: 'baseline',
              minWidth: 0,
            }}
          >
            {title && (
              <span style={truncate}>
                <Text type="supporting">{title}</Text>
              </span>
            )}
            <span style={{ ...truncate, flexShrink: 0, maxWidth: '40%' }}>
              <Text type="supporting" color="secondary">
                {host}
              </Text>
            </span>
          </button>
        )
      })}
    </div>
  )
}
