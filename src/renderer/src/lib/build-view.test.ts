import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { mediaUrl, progressView, resultView } from './build-view'

type Progress = Extract<MessageBlock, { type: 'progress' }>
type Result = Extract<MessageBlock, { type: 'result' }>
const progress = (p: Partial<Progress>): Progress => ({
  type: 'progress',
  id: 'p',
  stage: 'draft',
  state: 'running',
  ...p,
})
const GEN = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'

describe('mediaUrl', () => {
  it('builds the app-media address of a version file', () => {
    expect(mediaUrl(GEN, 'versions/v1/draft.mp4')).toBe(`app-media://${GEN}/versions/v1/draft.mp4`)
  })
})

describe('progressView', () => {
  it('shows a percentage and Cancel while running', () => {
    expect(
      progressView(progress({ fraction: 0.456, label: 'Drawing frames 5 of 10' })),
    ).toMatchObject({
      title: 'Making the draft',
      detail: 'Drawing frames 5 of 10',
      percent: 46,
      isIndeterminate: false,
      canCancel: true,
      canRetry: false,
    })
  })
  it('falls back to stage text only when there is no fraction', () => {
    expect(progressView(progress({ label: 'Starting the browser' }))).toMatchObject({
      isIndeterminate: true,
      detail: 'Starting the browser',
    })
  })
  it('says Queued and still allows cancel', () => {
    expect(progressView(progress({ state: 'queued' }))).toMatchObject({
      detail: 'Queued',
      canCancel: true,
    })
  })
  it('shows fixing and retrying with the app label', () => {
    expect(
      progressView(progress({ state: 'retrying', label: 'Fixing and retrying (1 of 2)' })),
    ).toMatchObject({
      detail: 'Fixing and retrying (1 of 2)',
      isIndeterminate: true,
      canCancel: false,
    })
  })
  it('offers Retry after cancel or interruption, not after a failure the chat explains', () => {
    expect(progressView(progress({ state: 'interrupted' }))).toMatchObject({
      canRetry: true,
      detail: 'Interrupted',
    })
    expect(progressView(progress({ state: 'cancelled' }))).toMatchObject({
      canRetry: true,
      detail: 'Cancelled',
    })
    expect(progressView(progress({ state: 'failed' }))).toMatchObject({
      canRetry: false,
      detail: 'Failed',
    })
  })
  it('names the final render', () => {
    expect(progressView(progress({ stage: 'final' })).title).toBe('Making the final video')
  })
  it('done shows full', () => {
    expect(progressView(progress({ state: 'done' }))).toMatchObject({
      percent: 100,
      detail: 'Done',
    })
  })
})

describe('resultView', () => {
  const result = (r: Partial<Result>): Result => ({
    type: 'result',
    id: 'r',
    stage: 'draft',
    versionId: 'v1',
    file: 'versions/v1/draft.mp4',
    width: 1080,
    height: 1920,
    ...r,
  })
  it('asks for a decision on an undecided draft', () => {
    expect(resultView(result({}))).toMatchObject({
      title: 'Draft of v1',
      needsDecision: true,
      aspectRatio: '1080 / 1920',
    })
  })
  it('shows what was decided', () => {
    expect(resultView(result({ decision: 'approved' }))).toMatchObject({
      needsDecision: false,
      note: 'Approved',
    })
    expect(resultView(result({ decision: 'changes-requested' })).note).toBe('Changes requested')
  })
  it('the final needs no decision', () => {
    expect(resultView(result({ stage: 'final', file: 'versions/v1/output.mp4' }))).toMatchObject({
      title: 'Final video v1',
      needsDecision: false,
    })
  })
  it('a removed version shows the roll back note and offers nothing', () => {
    expect(resultView(result({ removed: true }))).toMatchObject({
      isRemoved: true,
      needsDecision: false,
      canRequestChanges: false,
      note: 'Removed by roll back',
    })
  })
  it('the current final can be changed again, an older or decided one cannot', () => {
    const final = result({ stage: 'final', versionId: 'v2', file: 'versions/v2/output.mp4' })
    expect(resultView(final, 'v2').canRequestChanges).toBe(true)
    expect(resultView(final, 'v3').canRequestChanges).toBe(false)
    expect(resultView({ ...final, decision: 'changes-requested' }, 'v2').canRequestChanges).toBe(
      false,
    )
    expect(resultView(final).canRequestChanges).toBe(false)
  })
  it('a draft of an older version needs no decision', () => {
    expect(resultView(result({ versionId: 'v1' }), 'v2').needsDecision).toBe(false)
    expect(resultView(result({ versionId: 'v2' }), 'v2').needsDecision).toBe(true)
  })
})
