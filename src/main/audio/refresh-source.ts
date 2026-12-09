import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { Mood, ScriptLine } from '@shared/audio'

/** What the app remembers about a generation's narration, so it can be spoken again later (spec 021). */
export const VoiceoverMeta = z.object({
  lines: z.array(ScriptLine).min(1),
  /** Length of the narration itself, without the music tail. */
  narrationSeconds: z.number().positive().optional(),
  mood: Mood.optional(),
})
export type VoiceoverMeta = z.infer<typeof VoiceoverMeta>

const Cues = z.array(z.object({ start: z.number(), end: z.number(), lines: z.array(z.string()) }))

const metaFile = (compositionDir: string): string => join(compositionDir, 'audio', 'voiceover.json')

export async function readMeta(compositionDir: string): Promise<VoiceoverMeta | undefined> {
  try {
    return VoiceoverMeta.parse(JSON.parse(await readFile(metaFile(compositionDir), 'utf8')))
  } catch {
    return undefined
  }
}

export async function writeMeta(
  compositionDir: string,
  patch: Partial<VoiceoverMeta>,
): Promise<void> {
  const next = { ...(await readMeta(compositionDir)), ...patch }
  const parsed = VoiceoverMeta.safeParse(next)
  if (!parsed.success) return
  await mkdir(join(compositionDir, 'audio'), { recursive: true })
  await writeFile(metaFile(compositionDir), JSON.stringify(parsed.data, null, 2))
}

/**
 * The text an older video's narration said, from its caption file (the words that were heard, with the
 * script's spelling when it matched) and the end of the last caption. Undefined when there are no captions.
 */
export async function textFromCaptions(
  compositionDir: string,
): Promise<{ text: string; end: number } | undefined> {
  try {
    const raw: unknown = JSON.parse(
      await readFile(join(compositionDir, 'audio', 'captions.json'), 'utf8'),
    )
    const cues = Cues.parse(raw)
    const last = cues.at(-1)
    if (!last) return undefined
    return { text: cues.flatMap((c) => c.lines).join(' '), end: last.end }
  } catch {
    return undefined
  }
}
