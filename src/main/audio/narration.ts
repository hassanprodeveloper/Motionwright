import type { Sentence, Word } from '@shared/audio'
import { voiceIdOf } from '@shared/library'
import type { LibraryStore } from '../library/store'
import { alignScript, sentencesFromWords, wordsFromSentences } from './align'
import type { Transcriber } from './transcriber-port'
import type { Voice } from './voice-port'

export type Narration = { file: string; seconds: number; sentences: Sentence[]; words: Word[] }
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
  script: string,
  deps: Deps,
): Promise<NarrationResult> {
  const choice = voiceIdOf(setting)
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
      text: script,
      voiceId: choice.id,
      speed: 1,
      outFile: deps.narrationFile,
    })
    let words = wordsFromSentences(spoken.sentences) // the narration's own timing
    if (transcriber)
      words = await transcriber.transcribe(spoken.file).then(
        (heard) => alignScript(heard, script),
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
