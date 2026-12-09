import { describe, expect, it } from 'vitest'
import {
  controlsFor,
  formatTime,
  levelOf,
  loudness,
  micProblem,
  PASSAGE,
  quietProblem,
  timerView,
  readyProblem,
} from './recording-view'

describe('formatTime', () => {
  it('shows minutes and seconds', () => {
    expect(formatTime(0)).toBe('0:00')
    expect(formatTime(7.9)).toBe('0:07')
    expect(formatTime(30)).toBe('0:30')
    expect(formatTime(-1)).toBe('0:00')
  })
})

describe('timerView', () => {
  it('cannot stop before 5 seconds and says to keep going', () => {
    const v = timerView(4.9)
    expect(v.canStop).toBe(false)
    expect(v.hint).toMatch(/at least 5 seconds/)
  })
  it('can stop from 5 seconds and nudges toward 10 to 20', () => {
    expect(timerView(5).canStop).toBe(true)
    expect(timerView(7).hint).toMatch(/10 to 20/)
    expect(timerView(12).hint).toMatch(/Great length/)
    expect(timerView(25).hint).toMatch(/stop now/i)
  })
  it('hits the hard stop at 30 seconds', () => {
    expect(timerView(29.9).atLimit).toBe(false)
    expect(timerView(30).atLimit).toBe(true)
    expect(timerView(30).hint).toMatch(/30 second/)
  })
})

describe('loudness and the quiet check', () => {
  it('measures peak and rms across chunks', () => {
    const m = loudness([new Float32Array([0.5, -0.5]), new Float32Array([0, 0])])
    expect(m.peak).toBe(0.5)
    expect(m.rms).toBeCloseTo(Math.sqrt(0.5 / 4))
  })
  it('measures silence as zero', () => {
    expect(loudness([])).toEqual({ peak: 0, rms: 0 })
  })
  it('asks the user to move closer or speak up when the recording is too quiet', () => {
    expect(quietProblem({ peak: 0.05, rms: 0.01 })).toBe('Move closer or speak up.')
    expect(quietProblem({ peak: 0.5, rms: 0.004 })).toBe('Move closer or speak up.')
  })
  it('accepts normal speech', () => {
    expect(quietProblem({ peak: 0.4, rms: 0.05 })).toBeUndefined()
  })
  it('keeps the meter within 0 and 1', () => {
    expect(levelOf(0)).toBe(0)
    expect(levelOf(0.3)).toBeGreaterThan(0.3)
    expect(levelOf(3)).toBe(1)
  })
})

describe('micProblem', () => {
  it('explains a blocked microphone', () => {
    expect(micProblem('NotAllowedError')).toMatch(/blocked/i)
    expect(micProblem('SecurityError')).toMatch(/blocked/i)
  })
  it('explains a missing microphone', () => {
    expect(micProblem('NotFoundError')).toMatch(/No microphone/)
    expect(micProblem('OverconstrainedError')).toMatch(/No microphone/)
  })
  it('explains a busy or unknown failure plainly', () => {
    expect(micProblem('NotReadableError')).toMatch(/in use|another app/i)
    expect(micProblem(undefined)).toMatch(/Could not start/)
  })
})

describe('controlsFor', () => {
  it('offers Record at first and Stop while recording', () => {
    expect(controlsFor('idle')).toEqual({ record: true, stop: false, play: false, discard: false })
    expect(controlsFor('recording')).toEqual({
      record: false,
      stop: true,
      play: false,
      discard: false,
    })
  })
  it('offers play back, discard and record again once recorded; nothing while asking', () => {
    expect(controlsFor('recorded')).toEqual({
      record: true,
      stop: false,
      play: true,
      discard: true,
    })
    expect(controlsFor('requesting')).toEqual({
      record: false,
      stop: false,
      play: false,
      discard: false,
    })
    expect(controlsFor('error').record).toBe(true)
  })
})

describe('readyProblem', () => {
  const ok = { seconds: 12, rights: true, quiet: undefined }
  it('is ready when long enough, loud enough and the rights are confirmed', () => {
    expect(readyProblem(ok)).toBeUndefined()
  })
  it('names what is missing', () => {
    expect(readyProblem({ ...ok, seconds: 3 })).toMatch(/5 seconds/)
    expect(readyProblem({ ...ok, quiet: 'Move closer or speak up.' })).toBe(
      'Move closer or speak up.',
    )
    expect(readyProblem({ ...ok, rights: false })).toMatch(/right to use/)
  })
})

describe('PASSAGE', () => {
  it('is a few varied sentences, not a slogan', () => {
    expect(PASSAGE.length).toBeGreaterThanOrEqual(3)
    expect(new Set(PASSAGE).size).toBe(PASSAGE.length)
  })
})
