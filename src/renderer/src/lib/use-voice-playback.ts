import { useEffect, useMemo, useRef, useState } from 'react'
import { announcePlaying, stopWhenOthersPlay } from './audio-bus'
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
  const self = useRef(Symbol('voice-sample-playback'))
  useEffect(() => {
    const off = stopWhenOthersPlay(self.current, player.stop)
    const disconnect = player.connect()
    return () => {
      off()
      disconnect()
    }
  }, [player])
  return {
    playingId: state.playingId,
    problem: state.problem,
    play: (id: string) => {
      announcePlaying(self.current)
      return player.play(id)
    },
    stop: player.stop,
  }
}
