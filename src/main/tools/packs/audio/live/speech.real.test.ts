import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import speechScript from '../../../../audio/sidecar/speech.py?raw'
import { REAL } from '../../../../verify/testing/real-tools'
import { splitIntoChunks } from '../chunks'
import { parseWav } from '../stitch'
import { planDelivery, pauseSeconds } from './delivery'
import { createKokoroVoice, execWithInput } from './sidecar'

/**
 * Opt-in: `MW_REAL_TOOLS=1 MW_REAL_SPEECH_PYTHON=<python with kokoro-onnx> MW_REAL_KOKORO_DIR=<folder with
 * kokoro-v1.0.int8.onnx and voices-v1.0.bin> pnpm vitest run speech.real`. Spec 054 AC-4b: no gap at a chunk
 * boundary is longer than the planned pause + 50 ms.
 */
const python = process.env['MW_REAL_SPEECH_PYTHON']
const modelDir = process.env['MW_REAL_KOKORO_DIR']

describe.skipIf(!REAL || !python || !modelDir)('real Kokoro in chunks', () => {
  it(
    'joins chunks with no silence longer than the planned pause + 50 ms',
    { timeout: 600_000 },
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'mw-real-speech-'))
      const script = join(dir, 'speech.py')
      await writeFile(script, speechScript)
      const voice = createKokoroVoice({
        python: async () => python,
        script,
        exec: execWithInput(),
        modelDir: async () => modelDir,
      })
      const lines = Array.from({ length: 6 }, (_, i) => ({
        text: `This is sentence ${String(i)} of a short test of the chunked voiceover.`,
      }))
      const plan = planDelivery({ lines }, 1)
      const chunks = splitIntoChunks(plan.lines, 1, 6) // tiny chunks so there are several boundaries
      expect(chunks.length).toBeGreaterThan(1)
      const files: string[] = []
      for (const c of chunks) {
        const outFile = join(dir, `c${String(c.index)}.wav`)
        await voice.speak({ text: '', lines: c.pieces, voiceId: 'af_heart', speed: 1, outFile })
        files.push(outFile)
      }
      const { joinWavs } = await import('../stitch')
      const gaps = chunks.map((c) => pauseSeconds(c.pieces.at(-1) ?? { text: '' }))
      const out = join(dir, 'joined.wav')
      await joinWavs(files, gaps, out)
      const { rate, pcm } = parseWav(await readFile(out))
      const quiet = 300 // 16-bit amplitude treated as silence
      let run = 0
      let longest = 0
      for (let i = 0; i < pcm.length / 2; i += 1) {
        run = Math.abs(pcm.readInt16LE(i * 2)) < quiet ? run + 1 : 0
        longest = Math.max(longest, run)
      }
      expect(longest / rate).toBeLessThanOrEqual(Math.max(...gaps) + 0.05)
    },
  )
})
