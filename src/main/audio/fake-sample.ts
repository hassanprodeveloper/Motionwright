import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Sentence } from '@shared/audio'
import { splitSentences } from './sentences'
import type { SampleOutcome, SampleRequest, SampleSpeaker } from './sample-speaker'
import { encodeWav } from './wav'

const RATE = 8000
const SECONDS_PER_WORD = 0.35
const PAUSE = 0.25

/** Writes a tone that lasts 0.35 s per word at speed 1, with a quarter second between sentences. */
export async function writeFakeNarration(
  text: string,
  outFile: string,
  speed = 1,
): Promise<{ seconds: number; sentences: Sentence[] }> {
  const sentences: Sentence[] = []
  let clock = 0
  for (const s of splitSentences(text)) {
    const length = (s.split(/\s+/).length * SECONDS_PER_WORD) / speed
    sentences.push({ text: s, start: clock, end: clock + length })
    clock += length + PAUSE
  }
  if (sentences.length === 0) throw new Error('The script has no words to speak.')
  const seconds = clock - PAUSE
  const samples = new Float32Array(Math.round(seconds * RATE))
  for (let i = 0; i < samples.length; i += 1) samples[i] = 0.1 * Math.sin(i / 9)
  await writeFile(outFile, encodeWav(samples, RATE))
  return { seconds, sentences }
}

/** A sample speaker that speaks a tone and never needs the pack or the engine (tests of the tools around it). */
export function createFakeSampleSpeaker(blockedBy?: string): SampleSpeaker {
  const speak = async ({
    lines,
    workDir,
    pace,
    job,
    signal,
  }: Pick<
    SampleRequest,
    'lines' | 'workDir' | 'pace' | 'job' | 'signal'
  >): Promise<SampleOutcome> => {
    if (blockedBy) return { ok: false, error: blockedBy }
    lines.forEach((line, i) => {
      if (signal?.aborted) return
      job?.onSpeak({
        linesDone: i + 1,
        linesTotal: lines.length,
        remainingWords: 0,
        measure: {
          audioSeconds: line.text.split(/\s+/).length * SECONDS_PER_WORD,
          wallSeconds: 0.5,
          words: line.text.split(/\s+/).length,
        },
      })
    })
    await mkdir(workDir, { recursive: true })
    const file = join(workDir, 'narration.wav')
    const made = await writeFakeNarration(lines.map((l) => l.text).join(' '), file, pace ?? 1)
    return { ok: true, spoken: { file, ...made, report: { pieces: [], degraded: false } } }
  }
  return {
    blocker: async () => blockedBy,
    ownBlocker: async () => blockedBy,
    speak,
    speakOwn: speak,
  }
}
