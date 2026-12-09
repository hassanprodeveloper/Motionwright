import { useEffect, useMemo, useState } from 'react'
import { invoke } from './ipc'
import { createVoicePlayer, type VoicePlayerState } from './voice-player'

const idle: VoicePlayerState = { playingId: undefined, problem: undefined }

/** Plays voice samples one at a time; `problem` says which card could not play and why. */
export function useVoicePlayback() {
  const [state, setState] = useState<VoicePlayerState>(idle)
  const player = useMemo(
    () =>
      createVoicePlayer({
        sampleUrl: (id) => invoke('voices:sampleUrl', { id }),
        createAudio: (url) => new Audio(url),
        onChange: setState,
      }),
    [],
  )
  useEffect(() => player.connect(), [player])
  return {
    playingId: state.playingId,
    problem: state.problem,
    play: player.play,
    stop: player.stop,
  }
}
