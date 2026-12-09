import { describe, expect, it } from 'vitest'
import { createVoicePlayer, type PlayerAudio, type VoicePlayerState } from './voice-player'

class FakeAudio implements PlayerAudio {
  static all: FakeAudio[] = []
  paused = false
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  rejectPlay = false
  constructor(public url: string) {
    FakeAudio.all.push(this)
  }
  play(): Promise<void> {
    return this.rejectPlay ? Promise.reject(new Error('blocked')) : Promise.resolve()
  }
  pause(): void {
    this.paused = true
  }
}

const setup = (answer: (id: string) => Promise<{ url: string } | { missing: true }>) => {
  FakeAudio.all = []
  const states: VoicePlayerState[] = []
  const player = createVoicePlayer({
    sampleUrl: answer,
    createAudio: (url) => new FakeAudio(url),
    onChange: (s) => states.push(s),
  })
  return { player, states, last: () => states[states.length - 1] }
}
const ok = (id: string) => Promise.resolve({ url: `app-media://voice-sample/${id}` })

describe('createVoicePlayer', () => {
  it('starts idle', () => {
    expect(setup(ok).player.state).toEqual({ playingId: undefined, problem: undefined })
  })

  it('plays a sample and reports it as playing', async () => {
    const { player } = setup(ok)
    await player.play('zephyr')
    expect(player.state.playingId).toBe('zephyr')
    expect(FakeAudio.all[0]?.url).toBe('app-media://voice-sample/zephyr')
  })

  it('stops the first sample when another starts', async () => {
    const { player } = setup(ok)
    await player.play('zephyr')
    await player.play('puck')
    expect(FakeAudio.all[0]?.paused).toBe(true)
    expect(player.state.playingId).toBe('puck')
  })

  it('stop() pauses and clears the playing id', async () => {
    const { player } = setup(ok)
    await player.play('zephyr')
    player.stop()
    expect(FakeAudio.all[0]?.paused).toBe(true)
    expect(player.state.playingId).toBeUndefined()
  })

  it('clears the playing id when the sample ends', async () => {
    const { player } = setup(ok)
    await player.play('zephyr')
    FakeAudio.all[0]?.onended?.()
    expect(player.state.playingId).toBeUndefined()
  })

  it('marks the voice unavailable when the pack file is missing', async () => {
    const { player } = setup(() => Promise.resolve({ missing: true }))
    await player.play('zephyr')
    expect(player.state).toEqual({
      playingId: undefined,
      problem: { id: 'zephyr', kind: 'unavailable' },
    })
    expect(FakeAudio.all).toHaveLength(0)
  })

  it('reports a playback error and a failed lookup', async () => {
    const a = setup(ok)
    const pending = a.player.play('zephyr')
    await pending
    FakeAudio.all[0]?.onerror?.()
    expect(a.player.state.problem).toEqual({ id: 'zephyr', kind: 'error' })

    const b = setup(() => Promise.reject(new Error('ipc')))
    await b.player.play('puck')
    expect(b.player.state.problem).toEqual({ id: 'puck', kind: 'error' })
  })

  it('reports an error when the browser refuses to play', async () => {
    FakeAudio.all = []
    const player = createVoicePlayer({
      sampleUrl: ok,
      createAudio: (url) => Object.assign(new FakeAudio(url), { rejectPlay: true }),
      onChange: () => undefined,
    })
    await player.play('zephyr')
    expect(player.state).toEqual({ playingId: undefined, problem: { id: 'zephyr', kind: 'error' } })
  })

  it('ignores a slow lookup that was overtaken by a newer play', async () => {
    let release: (v: { url: string }) => void = () => undefined
    const slow = new Promise<{ url: string }>((r) => (release = r))
    const { player } = setup((id) => (id === 'slow' ? slow : ok(id)))
    const first = player.play('slow')
    await player.play('puck')
    release({ url: 'app-media://voice-sample/slow' })
    await first
    expect(player.state.playingId).toBe('puck')
    expect(FakeAudio.all).toHaveLength(1)
  })

  it('connect() disposer stops playback and silences later updates', async () => {
    const { player, states } = setup(ok)
    await player.play('zephyr')
    const count = states.length
    const dispose = player.connect()
    dispose()
    expect(FakeAudio.all[0]?.paused).toBe(true)
    FakeAudio.all[0]?.onended?.()
    expect(states).toHaveLength(count)
  })
})
