import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { OutputDetail } from '@shared/assets/gallery'
import type { ChatBlock } from '@shared/chat-blocks'
import { artifactView } from '../../lib/chat/artifact-view'
import { ArtifactCard } from './ArtifactCard'
import { ChatBlockView } from './ChatBlockView'
import { PreviewPanel } from './PreviewPanel'

type OutputBlock = Extract<ChatBlock, { type: 'output' }>
const OID = '44444444-4444-4444-8444-444444444444'
const block: OutputBlock = {
  type: 'output',
  id: 'o1',
  outputId: OID,
  versionId: 'v2',
  kind: 'image',
  title: 'Launch thumbnail',
}
const detail = {
  output: {
    id: OID,
    kind: 'image',
    title: 'Launch thumbnail',
    updatedAt: '2026-05-01T10:00:00.000Z',
    versions: [
      { id: 'v1', files: ['v1.png'] },
      { id: 'v2', files: ['v2.png'] },
    ],
  },
  versions: [
    { id: 'v1', urls: ['app-media://output/a/v1.png'] },
    { id: 'v2', urls: ['app-media://output/a/v2.png'] },
  ],
} as unknown as OutputDetail

describe('AC-3 artifact card', () => {
  it('uses the image of that exact version as thumbnail', () => {
    expect(artifactView(block, detail).thumbnailUrl).toBe('app-media://output/a/v2.png')
  })
  it('falls back to the kind while the detail loads', () => {
    expect(artifactView(block, undefined).thumbnailUrl).toBeUndefined()
  })
  it('is a button with title and version that opens the preview', () => {
    const html = renderToStaticMarkup(
      <ArtifactCard block={block} detail={detail} onOpen={() => {}} />,
    )
    expect(html).toContain('<button')
    expect(html).toContain('Launch thumbnail')
    expect(html).toContain('image · v2')
  })
  it('is not openable once removed', () => {
    const html = renderToStaticMarkup(
      <ArtifactCard block={{ ...block, removed: true }} detail={detail} onOpen={() => {}} />,
    )
    expect(html).toContain('Removed')
    expect(html).toContain('aria-disabled="true"')
  })
})

describe('AC-3 preview panel', () => {
  it('shows the exact version asked for', () => {
    const html = renderToStaticMarkup(
      <PreviewPanel
        open={{ outputId: OID, versionId: 'v1', title: 'Launch thumbnail', kind: 'image' }}
        detail={detail}
        onSelectVersion={() => {}}
        onClose={() => {}}
      />,
    )
    expect(html).toContain('v1.png')
    expect(html).not.toContain('v2.png')
  })
})

describe('inline preview in the chat', () => {
  it('shows the generated image itself above the card, not only a thumbnail', () => {
    const html = renderToStaticMarkup(
      <ChatBlockView
        block={block}
        isLast
        outputs={{ [OID]: detail }}
        onSend={() => {}}
        onRetry={() => {}}
        onCancelWait={() => {}}
      />,
    )
    expect(html).toContain('alt="Launch thumbnail v2"')
    expect(html).toContain('Launch thumbnail')
  })
  it('shows no preview for a removed version', () => {
    const html = renderToStaticMarkup(
      <ChatBlockView
        block={{ ...block, removed: true }}
        isLast
        outputs={{ [OID]: detail }}
        onSend={() => {}}
        onRetry={() => {}}
        onCancelWait={() => {}}
      />,
    )
    expect(html).not.toContain('alt="Launch thumbnail v2"')
  })
})
