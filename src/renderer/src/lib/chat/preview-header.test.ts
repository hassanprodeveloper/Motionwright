import { describe, expect, it } from 'vitest'
import type { OutputDetail } from '@shared/assets/gallery'
import { previewHeaderView } from './preview-header'

const detail = {
  output: {
    title: 'Launch thumbnail',
    kind: 'image',
    updatedAt: '2026-05-01T10:00:00.000Z',
    versions: [
      { id: 'v1', files: ['v1/thumb.png'] },
      { id: 'v2', files: ['v2/thumb.png', 'v2/extra.png'] },
    ],
  },
  versions: [
    { id: 'v1', isCurrent: false },
    { id: 'v2', isCurrent: true },
  ],
} as unknown as OutputDetail
const open = { title: 'Launch thumbnail', kind: 'image', versionId: 'v1' }

describe('AC-4 previewHeaderView', () => {
  it('has title, kind, update time and the version menu, newest first, current marked', () => {
    const v = previewHeaderView(open, detail)
    expect(v).toMatchObject({ title: 'Launch thumbnail', kind: 'image' })
    expect(v.updatedAt).toBe('2026-05-01T10:00:00.000Z')
    expect(v.versions).toEqual([
      { id: 'v2', label: 'v2 (current)', isOpen: false },
      { id: 'v1', label: 'v1', isOpen: true },
    ])
  })
  it('copies the main file path of the open version', () => {
    expect(previewHeaderView(open, detail).copyText).toBe('v1/thumb.png')
    expect(previewHeaderView({ ...open, versionId: 'v2' }, detail).copyText).toBe('v2/thumb.png')
  })
  it('has no menu or copy while loading', () => {
    const v = previewHeaderView(open, undefined)
    expect(v.versions).toEqual([])
    expect(v.copyText).toBeUndefined()
  })
})
