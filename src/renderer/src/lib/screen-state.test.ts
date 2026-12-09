import { describe, expect, it } from 'vitest'
import { errorMessage, screenState } from './screen-state'

describe('screenState', () => {
  it('is loading until loaded', () => {
    expect(screenState({ isLoaded: false, error: null, count: 0 })).toBe('loading')
  })
  it('shows the error over everything else', () => {
    expect(screenState({ isLoaded: true, error: 'boom', count: 3 })).toBe('error')
    expect(screenState({ isLoaded: false, error: 'boom', count: 0 })).toBe('error')
  })
  it('is empty when loaded with nothing', () => {
    expect(screenState({ isLoaded: true, error: null, count: 0 })).toBe('empty')
  })
  it('is ready with items', () => {
    expect(screenState({ isLoaded: true, error: null, count: 2 })).toBe('ready')
  })
})

describe('errorMessage', () => {
  it('uses the message of an Error and strips the Electron IPC prefix', () => {
    expect(
      errorMessage(new Error("Error invoking remote method 'gallery:list': Error: disk gone")),
    ).toBe('disk gone')
  })
  it('falls back for unknown values', () => {
    expect(errorMessage(42)).toBe('Something went wrong.')
  })
})
