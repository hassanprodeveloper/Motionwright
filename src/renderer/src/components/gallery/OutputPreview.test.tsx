import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { OutputDetail } from '@shared/assets/gallery'
import type { OutputKind } from '@shared/outputs'
import { previewOf } from '../../lib/gallery/preview-view'
import { OutputPreview } from './OutputPreview'

const detail = (kind: OutputKind, urls: string[]): OutputDetail => ({
  output: {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    sessionId: '11111111-1111-4111-8111-111111111111',
    kind,
    title: 'Launch',
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
    current: 'v1',
    lastVersion: 1,
    versions: [
      {
        id: 'v1',
        createdAt: '2026-12-11T10:00:00.000Z',
        files: urls.map((_, i) => `v1/f${String(i)}`),
      },
    ],
    collectionIds: [],
  },
  versions: [{ id: 'v1', createdAt: '2026-12-11T10:00:00.000Z', isCurrent: true, urls, bytes: 1 }],
})

describe('AC-49 an output version previews by its file type', () => {
  it('image, video and audio by extension', () => {
    expect(previewOf(detail('image', ['app-media://output/a/b/v1/t.png']), 'v1').type).toBe('image')
    expect(previewOf(detail('video', ['app-media://output/a/b/v1/final.mp4']), 'v1').type).toBe(
      'video',
    )
    expect(previewOf(detail('audio', ['app-media://output/a/b/v1/voice.wav']), 'v1').type).toBe(
      'audio',
    )
  })

  it('a pdf with a page image shows it; a brand kit is a file card', () => {
    const pdf = detail('pdf', [
      'app-media://output/a/b/v1/doc.pdf',
      'app-media://output/a/b/v1/p1.png',
    ])
    expect(previewOf(pdf, 'v1')).toMatchObject({
      type: 'image',
      url: 'app-media://output/a/b/v1/p1.png',
    })
    expect(
      previewOf(detail('brand-kit', ['app-media://output/a/b/v1/kit.json']), 'v1'),
    ).toMatchObject({ type: 'file', fileCount: 1 })
  })

  it('an unknown version or a deleted output is removed', () => {
    expect(previewOf(detail('image', ['app-media://output/a/b/v1/t.png']), 'v4').type).toBe(
      'removed',
    )
    expect(previewOf(null, 'v1').type).toBe('removed')
  })

  it('renders a video player for a video', () => {
    const html = renderToStaticMarkup(
      <OutputPreview
        detail={detail('video', ['app-media://output/a/b/v1/final.mp4'])}
        versionId="v1"
        size="block"
      />,
    )
    expect(html).toMatch(/<video[^>]*controls/)
    expect(html).toContain('app-media://output/a/b/v1/final.mp4')
  })
})
