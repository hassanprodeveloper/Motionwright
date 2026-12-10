import { describe, expect, it } from 'vitest'
import { AttachmentRef } from '@shared/attachments'

describe('AC-53 attachments keep their fields', () => {
  it('AttachmentRef keeps every field name (no rename)', () => {
    expect(Object.keys(AttachmentRef.shape).sort()).toEqual([
      'bytes',
      'file',
      'height',
      'id',
      'libraryId',
      'mime',
      'name',
      'sha256',
      'source',
      'thumb',
      'width',
    ])
  })
})
