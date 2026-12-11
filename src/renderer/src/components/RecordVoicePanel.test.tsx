import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Phase } from '../lib/recording-view'
import { RecordVoicePanel, type RecorderView } from './RecordVoicePanel'

const view = (phase: Phase, extra: Partial<RecorderView> = {}): RecorderView => ({
  phase,
  seconds: 0,
  level: 0,
  problem: '',
  playing: false,
  start: () => undefined,
  stop: () => undefined,
  play: () => undefined,
  discard: () => undefined,
  ...extra,
})
const render = (r: RecorderView, quiet?: string) =>
  renderToStaticMarkup(<RecordVoicePanel recorder={r} quiet={quiet} />)

describe('RecordVoicePanel', () => {
  it('shows the passage and a Record button first', () => {
    const out = render(view('idle'))
    expect(out).toContain('Record')
    expect(out).toContain('harbour')
    expect(out).not.toContain('Stop')
  })
  it('shows the timer, hint and Stop while recording', () => {
    const out = render(view('recording', { seconds: 3 }))
    expect(out).toContain('0:03')
    expect(out).toContain('at least 5 seconds')
    expect(out).toContain('Stop')
  })
  it('offers play back, discard and a quiet warning after a take', () => {
    const out = render(view('recorded', { seconds: 12 }), 'Move closer or speak up.')
    expect(out).toContain('Play back')
    expect(out).toContain('Discard')
    expect(out).toContain('Move closer or speak up.')
  })
  it('says why the microphone failed', () => {
    expect(
      render(view('error', { problem: 'No microphone found. Connect one and try again.' })),
    ).toContain('No microphone found')
  })
})
