import { useCallback, useEffect, useRef, useState } from 'react'
import { encodeWav, sampleCount } from './wav'
import { loudness, MAX_SECONDS, micProblem, quietProblem, type Phase } from './recording-view'

type Live = {
  stream: MediaStream
  ctx: AudioContext
  node: ScriptProcessorNode
  source: MediaStreamAudioSourceNode
}

/**
 * Records the microphone as raw samples (Web Audio, kept in memory) and plays them back.
 * ScriptProcessor is used because the page's CSP does not allow loading an AudioWorklet from a blob.
 * Nothing leaves this hook until the caller asks for `wav()`.
 */
export function useRecorder() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [seconds, setSeconds] = useState(0)
  const [level, setLevel] = useState(0)
  const [problem, setProblem] = useState('')
  const [playing, setPlaying] = useState(false)
  const [quiet, setQuiet] = useState<string | undefined>()
  const chunks = useRef<Float32Array<ArrayBuffer>[]>([])
  const rate = useRef(48000)
  const live = useRef<Live | undefined>(undefined)
  const player = useRef<AudioContext | undefined>(undefined)

  const release = useCallback(() => {
    const l = live.current
    live.current = undefined
    if (!l) return
    l.node.onaudioprocess = null
    l.source.disconnect()
    l.node.disconnect()
    l.stream.getTracks().forEach((t) => t.stop())
    void l.ctx.close()
  }, [])
  const stopPlayback = useCallback(() => {
    void player.current?.close().catch(() => undefined)
    player.current = undefined
    setPlaying(false)
  }, [])
  const stop = useCallback(() => {
    release()
    setLevel(0)
    setQuiet(quietProblem(loudness(chunks.current)))
    setPhase((p) => (p === 'recording' ? 'recorded' : p))
  }, [release])
  useEffect(() => () => (release(), stopPlayback()), [release, stopPlayback])

  const start = useCallback(async () => {
    stopPlayback()
    chunks.current = []
    setSeconds(0)
    setProblem('')
    setPhase('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
      const ctx = new AudioContext()
      rate.current = ctx.sampleRate
      const source = ctx.createMediaStreamSource(stream)
      const node = ctx.createScriptProcessor(4096, 1, 1)
      node.onaudioprocess = (e) => {
        const data = new Float32Array(e.inputBuffer.getChannelData(0))
        chunks.current.push(data)
        const total = sampleCount(chunks.current) / rate.current
        setSeconds(total)
        setLevel(data.reduce((peak, v) => Math.max(peak, Math.abs(v)), 0))
        if (total >= MAX_SECONDS) stop()
      }
      stream.getAudioTracks().forEach((t) => (t.onended = stop))
      source.connect(node)
      node.connect(ctx.destination) // silent: the output buffer is never written
      live.current = { stream, ctx, node, source }
      setPhase('recording')
    } catch (e) {
      release()
      setProblem(micProblem(e instanceof Error ? e.name : undefined))
      setPhase('error')
    }
  }, [release, stop, stopPlayback])

  const play = useCallback(() => {
    stopPlayback()
    const ctx = new AudioContext()
    const buffer = ctx.createBuffer(1, Math.max(1, sampleCount(chunks.current)), rate.current)
    let at = 0
    for (const c of chunks.current) {
      buffer.copyToChannel(c, 0, at)
      at += c.length
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.onended = stopPlayback
    player.current = ctx
    setPlaying(true)
    source.start()
  }, [stopPlayback])

  const discard = useCallback(() => {
    stopPlayback()
    chunks.current = []
    setSeconds(0)
    setPhase('idle')
  }, [stopPlayback])

  return {
    quiet,
    phase,
    seconds,
    level,
    problem,
    playing,
    wav: () => encodeWav(chunks.current, rate.current),
    start,
    stop,
    play,
    discard,
  }
}
