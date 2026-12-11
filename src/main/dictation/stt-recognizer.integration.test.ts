import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { hasSpeechEnginePackage, withStoreFolders } from './speech-recognizer-package'
import type { SttRecognizerEvent } from './stt-recognizer'
import { createTranscribeCppRecognizer } from './stt-transcribe-cpp-recognizer'

/**
 * Real engine, real models: set MW_STT_MODELS_DIR to a folder holding whisper-tiny-Q8_0.gguf,
 * parakeet-tdt-0.6b-v3-Q8_0.gguf, silero-vad-v6.2-F32.gguf and hello.wav (16 kHz mono, "Please make a
 * thirty second video about coffee, with a warm voice and bold captions."). Skipped otherwise.
 */
const dir = process.env['MW_STT_MODELS_DIR']
const engineDir = (): string => {
  const found = withStoreFolders(
    createRequire(import.meta.url).resolve.paths('transcribe-cpp') ?? [],
  ).find((p) => hasSpeechEnginePackage(p))
  if (!found) throw new Error('transcribe-cpp is not installed for this machine')
  return found
}

/** 16-bit PCM mono samples of a WAV file, as floats. */
function readWav(file: string): Float32Array {
  const bytes = readFileSync(file)
  const at = bytes.indexOf('data', 12, 'latin1')
  const pcm = new Int16Array(
    bytes.buffer.slice(
      bytes.byteOffset + at + 8,
      bytes.byteOffset + bytes.length - ((bytes.length - at - 8) % 2),
    ),
  )
  return Float32Array.from(pcm, (v) => v / 32768)
}

async function transcribe(model: string, audio: Float32Array, withVad: boolean) {
  const events: SttRecognizerEvent[] = []
  const recognizer = await createTranscribeCppRecognizer(
    {
      speechModulesDir: engineDir(),
      modelDir: dir ?? '',
      files: [model],
      sampleRate: 16_000,
      ...(withVad ? { vadModelPath: join(dir ?? '', 'silero-vad-v6.2-F32.gguf') } : {}),
    },
    (event) => events.push(event),
  )
  recognizer.open('s1', [])
  const frame = 1_600 // the renderer's 100 ms frames
  for (let i = 0; i < audio.length; i += frame)
    await recognizer.feed('s1', audio.slice(i, i + frame), 16_000)
  await recognizer.finish('s1')
  const text = events
    .filter((e) => e.type === 'chunk')
    .map((e) => e.text)
    .join(' ')
  return { text: text.toLowerCase(), events }
}

describe.skipIf(!dir)('transcribe-cpp recognizer on real models', () => {
  const hello = dir ? readWav(join(dir, 'hello.wav')) : new Float32Array()
  const silence = new Float32Array(16_000 * 2)
  const twice = Float32Array.from([...hello, ...silence, ...hello])

  it('Whisper Tiny transcribes hello.wav', async () => {
    const started = performance.now()
    const { text } = await transcribe('whisper-tiny-Q8_0.gguf', hello, false)
    console.info(`whisper-tiny ${Math.round(performance.now() - started)} ms: ${text}`)
    expect(text).toContain('coffee')
    expect(text).toContain('captions')
  }, 120_000)

  it('Whisper Tiny with the Silero VAD cuts at the pause and says each phrase', async () => {
    const started = performance.now()
    const { text, events } = await transcribe('whisper-tiny-Q8_0.gguf', twice, true)
    console.info(`whisper-tiny+vad ${Math.round(performance.now() - started)} ms: ${text}`)
    expect(events.some((e) => e.type === 'speech-pending' && e.pending)).toBe(true)
    expect(events.filter((e) => e.type === 'partial').length).toBeGreaterThanOrEqual(1)
    expect(text.split('coffee').length - 1).toBe(2)
  }, 180_000)

  it('Parakeet TDT v3 transcribes hello.wav', async () => {
    const started = performance.now()
    const { text } = await transcribe('parakeet-tdt-0.6b-v3-Q8_0.gguf', hello, true)
    console.info(`parakeet-v3 ${Math.round(performance.now() - started)} ms: ${text}`)
    expect(text).toMatch(/thirty|30/)
    expect(text).toContain('coffee')
  }, 300_000)
})
