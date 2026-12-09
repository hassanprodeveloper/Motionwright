import { describe, expect, it } from 'vitest'
import { MessageBlock, UserMessage } from './blocks'
import { canvasOf } from './canvas'
import { RenderEvent } from './render'
import { Version } from './version'

describe('RenderEvent', () => {
  it('accepts progress, done and error', () => {
    for (const e of [
      { type: 'progress', fraction: 0.4, stage: 'Capturing frames' },
      { type: 'done', outFile: '/tmp/a.mp4' },
      { type: 'error', error: 'boom' },
    ])
      expect(RenderEvent.safeParse(e).success).toBe(true)
  })
  it('keeps progress between 0 and 1', () => {
    expect(RenderEvent.safeParse({ type: 'progress', fraction: 1.5 }).success).toBe(false)
  })
})

describe('build blocks', () => {
  it('accepts progress and result blocks', () => {
    const progress = { type: 'progress', id: 'p', stage: 'draft', state: 'running', fraction: 0.2 }
    const result = {
      type: 'result',
      id: 'r',
      stage: 'draft',
      versionId: 'v1',
      file: 'versions/v1/draft.mp4',
      width: 1920,
      height: 1080,
    }
    expect(MessageBlock.safeParse(progress).success).toBe(true)
    expect(MessageBlock.safeParse(result).success).toBe(true)
    expect(MessageBlock.safeParse({ ...progress, state: 'nope' }).success).toBe(false)
  })
  it('accepts a decision on a result', () => {
    expect(
      UserMessage.safeParse({ kind: 'result-decision', resultId: 'r', decision: 'approved' })
        .success,
    ).toBe(true)
  })
})

describe('Version', () => {
  it('numbers from 1 and names the folder id', () => {
    const v = { id: 'v1', number: 1, stage: 'draft', createdAt: 'now', draftFile: 'x/draft.mp4' }
    expect(Version.safeParse(v).success).toBe(true)
    expect(Version.safeParse({ ...v, number: 0 }).success).toBe(false)
    expect(Version.safeParse({ ...v, id: 'x' }).success).toBe(false)
  })
})

describe('canvasOf', () => {
  it('has temporary sizes per video destination', () => {
    expect(canvasOf('youtube-video')).toEqual({ width: 1920, height: 1080 })
    expect(canvasOf('ad')).toEqual({ width: 1920, height: 1080 })
    expect(canvasOf('youtube-short')).toEqual({ width: 1080, height: 1920 })
    expect(canvasOf('instagram-reel')).toEqual({ width: 1080, height: 1920 })
  })
  it('has a size for still kinds too', () => {
    expect(canvasOf('instagram-post')).toEqual({ width: 1080, height: 1350 })
  })
})
