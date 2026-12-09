import { describe, expect, it } from 'vitest'
import { MessageBlock } from './blocks'
import { Version } from './version'

const base = {
  id: 'v2',
  number: 2,
  stage: 'draft',
  createdAt: 'now',
  draftFile: 'versions/v2/d.mp4',
}

describe('Version', () => {
  it('keeps the request that produced it, which is optional', () => {
    expect(Version.parse(base).request).toBeUndefined()
    expect(Version.parse({ ...base, request: 'Slower intro' }).request).toBe('Slower intro')
  })
})

describe('roll back blocks', () => {
  it('accepts a version note', () => {
    expect(
      MessageBlock.safeParse({ type: 'version-note', id: 'n', text: 'Rolled back to v1.' }).success,
    ).toBe(true)
  })
  it('lets a result block be marked removed', () => {
    const result = {
      type: 'result',
      id: 'r',
      stage: 'draft',
      versionId: 'v2',
      file: 'versions/v2/draft.mp4',
      width: 1080,
      height: 1920,
    }
    expect(MessageBlock.parse({ ...result, removed: true })).toMatchObject({ removed: true })
    expect(MessageBlock.safeParse(result).success).toBe(true)
  })
})
