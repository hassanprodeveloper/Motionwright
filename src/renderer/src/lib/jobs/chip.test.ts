import { describe, expect, it } from 'vitest'
import { chipView } from './chip'
import { at, job } from './test-jobs'

describe('AC-36 job chip view in the chat', () => {
  it('shows the block label and "Loading" before the job is known', () => {
    expect(chipView('Rendering Launch video', undefined)).toMatchObject({
      label: 'Rendering Launch video',
      statusWord: 'Loading',
      detail: '',
      percent: undefined,
    })
  })

  it('shows step and percent while running', () => {
    const v = chipView(
      'x',
      job({ status: 'running', startedAt: at(1), step: 'Capturing frames', progress: 0.25 }),
    )
    expect(v).toMatchObject({
      label: 'Rendering Launch video',
      statusWord: 'Running',
      tone: 'info',
      detail: 'Capturing frames',
      percent: 25,
    })
  })

  it('shows the error of a failed job and no bar', () => {
    const v = chipView('x', job({ status: 'failed', error: 'Chrome crashed', endedAt: at(2) }))
    expect(v).toMatchObject({
      statusWord: 'Failed',
      tone: 'error',
      detail: 'Chrome crashed',
      percent: undefined,
    })
  })

  it('shows the error of an interrupted job too', () => {
    const v = chipView(
      'x',
      job({ status: 'interrupted', error: 'The app closed.', endedAt: at(2) }),
    )
    expect(v).toMatchObject({ tone: 'warning', detail: 'The app closed.' })
  })

  it('shows Done with no detail when finished', () => {
    expect(chipView('x', job({ status: 'done', endedAt: at(3) }))).toMatchObject({
      statusWord: 'Done',
      detail: '',
    })
  })
})

describe('spec 062 elapsed time and actions', () => {
  it('shows elapsed time and Cancel while running', () => {
    const start = job({ status: 'running', startedAt: at(0) })
    const v = chipView('x', start, Date.parse(at(0)) + 65_000)
    expect(v.elapsed).toBe('1m 05s')
    expect(v.canCancel).toBe(true)
    expect(v.canRetry).toBe(false)
  })
  it('offers Retry, not Cancel, once failed', () => {
    const v = chipView('x', job({ status: 'failed', error: 'x', endedAt: at(2) }))
    expect(v).toMatchObject({ canCancel: false, canRetry: true })
  })
})
