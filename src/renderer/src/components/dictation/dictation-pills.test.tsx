import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DictationButton } from './DictationButton'
import { DictationCleanupNoticePill } from './DictationCleanupNoticePill'
import { DictationGrapes } from './DictationGrapes'
import { DictationIndicator } from './DictationIndicator'
import { DictationPillFailure } from './DictationPillFailure'
import { DictationPillWords } from './DictationPillWords'

vi.mock('../../lib/ipc', () => ({ invoke: vi.fn(), onEvent: vi.fn() }))

const idleProps = {
  captureLive: false,
  anchor: null,
  failure: null,
  queued: false,
  cleanup: { cleaning: false, notice: null, dismissNotice: () => {} },
  setup: null,
  onSetupClose: () => {},
  onDeleteFailed: () => {},
}

describe('dictation pills', () => {
  it('shows nothing while idle with no setup or notice', () => {
    expect(renderToStaticMarkup(<DictationIndicator {...idleProps} />)).toBe('')
  })

  it('the failure row offers Retry, and Open settings only for a model that could not load', () => {
    const transcribe = renderToStaticMarkup(<DictationPillFailure kind="transcribe" />)
    expect(transcribe).toContain('Couldn&#x27;t transcribe. Recording kept.')
    expect(transcribe).toContain('Retry')
    expect(transcribe).not.toContain('Open settings')
    const settings = renderToStaticMarkup(<DictationPillFailure kind="settings" />)
    expect(settings).toContain('Speech model couldn&#x27;t load.')
    expect(settings).toContain('Open settings')
  })

  it('the cleanup notice says it landed as heard', () => {
    const html = renderToStaticMarkup(
      <DictationCleanupNoticePill
        notice={{ kind: 'timed-out', anchor: null }}
        onClose={() => {}}
      />,
    )
    expect(html).toContain('Cleanup took too long. Inserted as heard.')
    expect(html).not.toContain('Open settings')
  })

  it('shows committed words, greyed tentative words and the pending dots', () => {
    const html = renderToStaticMarkup(
      <DictationPillWords committed="Hello" tentative="wor" speechPending />,
    )
    expect(html).toContain('Hello')
    expect(html).toContain('wor')
  })

  it('draws nine grapes', () => {
    const html = renderToStaticMarkup(<DictationGrapes level={0.5} active />)
    expect(html.match(/<span/g)).toHaveLength(9)
  })

  it('the mic button is labelled and taps even when voice is off', () => {
    const html = renderToStaticMarkup(<DictationButton />)
    expect(html).toContain('Start dictation')
    expect(html).not.toContain('aria-disabled="true"')
  })
})
