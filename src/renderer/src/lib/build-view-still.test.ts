import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { progressView, resultView } from './build-view'

type Result = Extract<MessageBlock, { type: 'result' }>
type Progress = Extract<MessageBlock, { type: 'progress' }>
const result = (media: Result['media'], extra: Partial<Result> = {}): Result => ({
  type: 'result',
  id: 'r',
  stage: 'final',
  versionId: 'v2',
  file: 'versions/v2/output.png',
  width: 1080,
  height: 1350,
  media,
  ...extra,
})
const progress = (media: Progress['media']): Progress => ({
  type: 'progress',
  id: 'p',
  stage: 'final',
  state: 'running',
  fraction: 0.4,
  label: 'Exporting slide 3 of 8',
  media,
})

describe('resultView for stills', () => {
  it.each([
    ['image', 'Image v2'],
    ['slider', 'Slider v2'],
    ['pdf', 'PDF post v2'],
  ] as const)('titles a %s', (media, title) => {
    expect(resultView(result(media), 'v2').title).toBe(title)
  })
  it('never asks for approval, but lets the current one be changed', () => {
    expect(resultView(result('image'), 'v2')).toMatchObject({
      needsDecision: false,
      canRequestChanges: true,
    })
    expect(resultView(result('image'), 'v3').canRequestChanges).toBe(false)
  })
  it('keeps the video titles', () => {
    expect(resultView(result('video'), 'v2').title).toBe('Final video v2')
    expect(resultView(result(undefined, { stage: 'draft' }), 'v2').title).toBe('Draft of v2')
  })
})

describe('progressView for stills', () => {
  it('titles the export and shows the label', () => {
    expect(progressView(progress('slider'))).toMatchObject({
      title: 'Exporting',
      detail: 'Exporting slide 3 of 8',
      percent: 40,
    })
  })
  it('keeps the video titles', () => {
    expect(progressView(progress(undefined)).title).toBe('Making the final video')
  })
})
