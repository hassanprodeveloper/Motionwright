import type { ScriptLine, Sentence, Word } from '@shared/audio'
import { voiceIdOf } from '@shared/library'
import type { LibraryStore } from '../library/store'
import { alignScript, anchorToSentences, sentencesFromWords, wordsFromSentences } from './align'
import type { Transcriber } from './transcriber-port'
import { SAMPLE_NEEDS_ENGINE } from './voice-kind'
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

type Deps = {
  library: LibraryStore
  voice: () => Promise<Voice | undefined>
  transcriber: () => Promise<Transcriber | undefined>
  /** Absolute path for the generated narration. */
  narrationFile: string
}

/** Makes (preset voice) or finds (recording) the narration, with word times for captions. */
export async function prepareNarration(
  setting: string,
  input: NarrationInput,
  deps: Deps,
): Promise<NarrationResult> {
  const choice = voiceIdOf(setting)
  if (choice.kind === 'sample') return { ok: false, error: SAMPLE_NEEDS_ENGINE }
  const transcriber = await deps.transcriber()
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
    let words = wordsFromSentences(spoken.sentences) // the narration's own timing
    if (transcriber)
      words = await transcriber.transcribe(spoken.file).then(
        (heard) =>
          anchorToSentences(
            alignScript(heard, spoken.sentences.map((s) => s.text).join(' ')),
            spoken.sentences,
          ),
        () => words,
      )
    return {
      ok: true,
      narration: { file: spoken.file, seconds: spoken.seconds, sentences: spoken.sentences, words },
    }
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
