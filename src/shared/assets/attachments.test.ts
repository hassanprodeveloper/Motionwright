import { describe, expect, it } from 'vitest'
import * as attachments from '@shared/attachments'
import { AttachmentRef } from '@shared/attachments'
import { attachmentMediaUrl } from './media-url'

const SID = '11111111-1111-4111-8111-111111111111'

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

describe('AC-53 attachments use the attachment media host', () => {
  it('attachmentUrl(generationId) is gone; attachmentMediaUrl addresses file and thumb', () => {
    expect('attachmentUrl' in attachments).toBe(false)
    expect(attachmentMediaUrl(SID, 'attachments/a b.png')).toBe(
      `app-media://attachment/${SID}/a%20b.png`,
    )
    expect(attachmentMediaUrl(SID, 'attachments/a.thumb.jpg')).toBe(
      `app-media://attachment/${SID}/a.thumb.jpg`,
    )
  })
})
