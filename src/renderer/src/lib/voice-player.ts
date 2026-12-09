/** The slice of HTMLAudioElement the player uses, so tests can pass a fake. */
export interface PlayerAudio {
  onended: ((ev: Event) => unknown) | null
  onerror: OnError | null
  play(): Promise<void>
  pause(): void
}

type OnError = (ev: Event | string) => unknown

export type VoiceProblem = { id: string; kind: 'unavailable' | 'error' }
export type VoicePlayerState = { playingId: string | undefined; problem: VoiceProblem | undefined }

type SampleUrl = { url: string } | { missing: true }
type Deps = {
  sampleUrl: (id: string) => Promise<SampleUrl>
  createAudio: (url: string) => PlayerAudio
  onChange: (state: VoicePlayerState) => void
}

/** Plays voice samples one at a time (spec 038). Starting another sample stops the first. */
export function createVoicePlayer({ sampleUrl, createAudio, onChange }: Deps) {
  let state: VoicePlayerState = { playingId: undefined, problem: undefined }
  let audio: PlayerAudio | undefined
  let ticket = 0
  let disposed = false

  const set = (next: VoicePlayerState) => {
    state = next
    if (!disposed) onChange(state)
  }
  const halt = () => {
    ticket += 1
    if (audio) {
      audio.onended = null
      audio.onerror = null
      audio.pause()
      audio = undefined
    }
  }
  const fail = (id: string, kind: VoiceProblem['kind']) =>
    set({ playingId: undefined, problem: { id, kind } })

  return {
    get state() {
      return state
    },
    async play(id: string): Promise<void> {
      halt()
      const mine = ticket
      set({ playingId: undefined, problem: undefined })
      let found: SampleUrl
      try {
        found = await sampleUrl(id)
      } catch {
        if (mine === ticket) fail(id, 'error')
        return
      }
      if (mine !== ticket) return
      if ('missing' in found) return fail(id, 'unavailable')
      const el = createAudio(found.url)
      audio = el
      el.onended = () => {
        if (audio === el) set({ playingId: undefined, problem: undefined })
      }
      el.onerror = () => {
        if (audio === el) fail(id, 'error')
      }
      set({ playingId: id, problem: undefined })
      try {
        await el.play()
      } catch {
        if (audio === el) fail(id, 'error')
      }
    },
    stop(): void {
      halt()
      set({ playingId: undefined, problem: undefined })
    },
    /** Starts reporting changes (also after a dispose, as React StrictMode remounts); returns the disposer. */
    connect(): () => void {
      disposed = false
      return () => {
        halt()
        disposed = true
      }
    },
  }
}
