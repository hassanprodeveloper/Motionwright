import { describe, expect, it } from 'vitest'
import {
  VideoFinalInput,
  VideoRenderInput,
  VideoRenderPayload,
  VideoVerifyInput,
  VideoWriteInput,
} from './inputs'

const id = '6f2feee9-84db-43e0-a597-1c2f42e5b0b8'
const file = { path: 'index.html', content: '<div id="root"></div>' }

describe('AC-6 video input schemas', () => {
  it('video_write takes a kebab name, a target and 1..30 files', () => {
    expect(
      VideoWriteInput.safeParse({ name: 'launch-video', target: 'youtube-short', files: [file] })
        .success,
    ).toBe(true)
    expect(
      VideoWriteInput.safeParse({ name: 'Launch Video', target: 'youtube-short', files: [file] })
        .success,
    ).toBe(false)
    expect(VideoWriteInput.safeParse({ name: 'a', target: 'tiktok', files: [file] }).success).toBe(
      false,
    )
    expect(
      VideoWriteInput.safeParse({ name: 'a', target: 'youtube-video', files: [] }).success,
    ).toBe(false)
  })
  it('video_write takes placed elements (fonts included) and an audio output handle', () => {
    const base = { name: 'a', target: 'youtube-short', files: [file] }
    const ok = VideoWriteInput.parse({
      ...base,
      elements: [
        { ref: { id: 'f', kind: 'font' }, as: 'heading.woff2' },
        { ref: { id: 'l', kind: 'logo' }, as: 'logo.svg' },
      ],
      audio: { outputId: id, versionId: 'v2' },
    })
    expect(ok.elements).toHaveLength(2)
    expect(ok.audio).toEqual({ outputId: id, versionId: 'v2' })
    const bad = [
      { ref: { id: 'f', kind: 'font' }, as: 'heading.png' },
      { ref: { id: 'i', kind: 'image' }, as: 'face.ttf' },
      { ref: { id: 'v', kind: 'voice' } },
    ]
    for (const e of bad)
      expect(VideoWriteInput.safeParse({ ...base, elements: [e] }).success).toBe(false)
  })
  it('render inputs: final needs an outputId, draft does not', () => {
    expect(VideoRenderInput.safeParse({ name: 'a', title: 'Launch' }).success).toBe(true)
    // S5: alpha is opt-in, webm unless prores is asked for
    expect(VideoRenderInput.parse({ name: 'a', title: 'Launch' })).toMatchObject({
      alpha: false,
      alphaFormat: 'webm',
    })
    expect(
      VideoRenderInput.safeParse({ name: 'a', title: 'L', alpha: true, alphaFormat: 'gif' })
        .success,
    ).toBe(false)
    expect(VideoFinalInput.safeParse({ name: 'a', title: 'Launch' }).success).toBe(false)
    expect(VideoFinalInput.safeParse({ name: 'a', title: 'Launch', outputId: id }).success).toBe(
      true,
    )
  })
  it('verify defaults to 6 frames and caps 4..12', () => {
    expect(VideoVerifyInput.parse({ outputId: id }).frames).toBe(6)
    expect(VideoVerifyInput.safeParse({ outputId: id, frames: 20 }).success).toBe(false)
    expect(VideoVerifyInput.safeParse({ outputId: id, versionId: 'v0' }).success).toBe(false)
  })
  it('job payload is strict', () => {
    const p = { sessionId: id, name: 'a', title: 'T', stage: 'draft', target: 'youtube-video' }
    expect(VideoRenderPayload.safeParse(p).success).toBe(true)
    expect(VideoRenderPayload.safeParse({ ...p, stage: 'preview' }).success).toBe(false)
  })
})
