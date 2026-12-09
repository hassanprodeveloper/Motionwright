import type { ScriptLine, Sentence, Word } from '@shared/audio'
import { voiceIdOf } from '@shared/library'
import type { LibraryStore } from '../library/store'
import { alignScript, anchorToSentences, sentencesFromWords, wordsFromSentences } from './align'
import type { Transcriber } from './transcriber-port'
import type { SampleOutcome } from './sample-speaker'
import type { Voice } from './voice-port'

export type Narration = { file: string; seconds: number; sentences: Sentence[]; words: Word[] }
/** What the agent wrote: lines for the ear (preferred) or a plain script. */
export type NarrationInput = {
  script?: string | undefined
  lines?: ScriptLine[] | undefined
  /** Pace multiplier (default 1); refresh uses it to keep the old length. */
  speed?: number | undefined
}
export type NarrationResult =
  { ok: true; narration: Narration; transcript?: string } | { ok: false; error: string }

export type NarrationDeps = {
  library: LibraryStore
  voice: () => Promise<Voice | undefined>
  transcriber: () => Promise<Transcriber | undefined>
  /** Absolute path for the generated narration. */
  narrationFile: string
  /** Speaks lines in a sample voice (spec 038); undefined when the voice engine is not wired. */
  sample?: ((sampleId: string, input: NarrationInput) => Promise<SampleOutcome>) | undefined
}

type Spoken = { file: string; seconds: number; sentences: Sentence[] }

/** Word times of a spoken narration: the narration's own timing, replaced by what the transcriber heard. */
async function timed(spoken: Spoken, transcriber: Transcriber | undefined): Promise<Narration> {
  let words = wordsFromSentences(spoken.sentences)
  if (transcriber)
    words = await transcriber.transcribe(spoken.file).then(
      (heard) =>
        anchorToSentences(
          alignScript(heard, spoken.sentences.map((s) => s.text).join(' ')),
          spoken.sentences,
        ),
      () => words,
    )
  return { file: spoken.file, seconds: spoken.seconds, sentences: spoken.sentences, words }
}

/** Makes (preset voice) or finds (recording) the narration, with word times for captions. */
export async function prepareNarration(
  setting: string,
  input: NarrationInput,
  deps: NarrationDeps,
): Promise<NarrationResult> {
  const choice = voiceIdOf(setting)
  const transcriber = await deps.transcriber()
  if (choice.kind === 'sample') {
    if (!deps.sample) return { ok: false, error: 'The voice engine is not available in this app.' }
    const made = await deps.sample(choice.id, input)
    return made.ok
      ? { ok: true, narration: await timed(made.spoken, transcriber) }
      : { ok: false, error: made.error }
  }
  if (choice.kind === 'preset') {
    const voice = await deps.voice()
    if (!voice)
      return {
        ok: false,
        error:
          'The voice module is not installed, so preset voices cannot speak. Tell the user to install it on the Setup page, or to pick "No voiceover" or a narration recording.',
      }
    const spoken = await voice.speak({
      text: input.lines?.map((l) => l.text).join(' ') ?? input.script ?? '',
      ...(input.lines ? { lines: input.lines } : {}),
      voiceId: choice.id,
      speed: input.speed ?? 1,
      outFile: deps.narrationFile,
    })
    return { ok: true, narration: await timed(spoken, transcriber) }
  }
  const entry = await deps.library.get('voices', choice.id)
  if (!entry) return { ok: false, error: 'That narration recording is no longer in the library.' }
  let words = entry.transcript ?? []
  if (words.length === 0 && transcriber) {
    words = await transcriber.transcribe(deps.library.filePath('voices', entry)).catch(() => [])
    if (words.length > 0) await deps.library.setTranscript('voices', entry.id, words)
  }
  const sentences = words.length
    ? sentencesFromWords(words)
    : [{ text: '(narration recording, not transcribed)', start: 0, end: entry.seconds }]
  return {
    ok: true,
    narration: {
      file: deps.library.filePath('voices', entry),
      seconds: entry.seconds,
      sentences,
      words,
    },
    transcript: words.map((w) => w.text).join(' '),
  }
}
