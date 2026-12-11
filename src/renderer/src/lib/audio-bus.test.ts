import { describe, expect, it, vi } from 'vitest'
import { announcePlaying, stopWhenOthersPlay } from './audio-bus'

describe('audio bus', () => {
  it('stops the others but not the player that starts, and stops listening after unsubscribe', () => {
    const [a, b] = [Symbol('a'), Symbol('b')]
    const [stopA, stopB] = [vi.fn(), vi.fn()]
    const offA = stopWhenOthersPlay(a, stopA)
    stopWhenOthersPlay(b, stopB)
    announcePlaying(a)
    expect(stopA).not.toHaveBeenCalled()
    expect(stopB).toHaveBeenCalledOnce()
    offA()
    announcePlaying(b)
    expect(stopA).not.toHaveBeenCalled()
  })
})
