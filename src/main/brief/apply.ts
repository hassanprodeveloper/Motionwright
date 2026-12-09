import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { DesignBrief } from '@shared/design-brief'
import type { GenerationSettings, Kind } from '@shared/generation'
import { readSnapshot } from '../brand/snapshot'
import type { GenerationStore } from '../generations/store'
import { listStyles } from '../knowledge'
import { isValidMusic, isValidVoice } from '../library/choices'
import type { AudioChoices } from '../library/choices'
import { appendDesignNote } from './notes'
import { parseBrief } from './parse'
import { renderBrief } from './render'

type Patch = Pick<GenerationSettings, 'style' | 'voice' | 'music' | 'captions'>

/**
 * Which parts of a brief the generation can take, using only the existing validated paths (ADR 0011).
 * Anything unknown on this machine is dropped with a one-line notice, never an error (spec 014).
 * Kind and destination are not here on purpose: a brief never changes them (ADR 0010).
 */
export function planBrief(
  brief: DesignBrief,
  choices: AudioChoices,
  kind: Kind,
): { patch: Patch; notices: string[] } {
  const notices: string[] = []
  const styleOk = brief.style !== null && listStyles().some((s) => s.id === brief.style)
  if (brief.style && !styleOk) notices.push(`Style "${brief.style}" is not available here.`)
  const isVideo = kind === 'video'
  if (!isVideo && (brief.audio.voice || brief.audio.music))
    notices.push('Voice and music are for videos only, so they were left out.')
  const voice = isVideo && brief.audio.voice ? brief.audio.voice.id : null
  const voiceOk = voice !== null && isValidVoice(choices, voice)
  if (isVideo && voice && !voiceOk) notices.push(`Voice "${voice}" is not in your voices.`)
  const music = isVideo ? brief.audio.music : null
  const musicOk = music !== null && isValidMusic(choices, music)
  if (isVideo && music && !musicOk) notices.push(`Music "${music}" is not in your music.`)
  return {
    patch: {
      style: styleOk ? brief.style : null,
      voice: voiceOk ? voice : null,
      music: musicOk ? music : null,
      captions: voiceOk && brief.audio.captions,
    },
    notices,
  }
}

const file = (folder: string): string => join(folder, 'design-brief.md')

/** The applied brief of a generation as Markdown, or undefined when it started without one. */
export async function readAppliedBrief(folder: string): Promise<string | undefined> {
  try {
    return await readFile(file(folder), 'utf8')
  } catch {
    return undefined
  }
}

const list = (o: Record<string, string>, f: (k: string, v: string) => string): string =>
  Object.entries(o)
    .map(([k, v]) => f(k, v))
    .join(', ')

/**
 * Applies a parsed brief to a generation: validated settings, the brief itself as `design-brief.md`, starting
 * design notes (only when there is no brand kit, which has its own colours and fonts), and one decision line.
 * Returns the notices for the parts that were left out.
 */
export async function applyBrief(
  store: GenerationStore,
  id: string,
  brief: DesignBrief,
  choices: AudioChoices,
): Promise<string[]> {
  const settings = await store.readSettings(id)
  const { patch, notices } = planBrief(brief, choices, settings.kind)
  await store.writeSettings(id, { ...settings, ...patch })
  const folder = store.folder(id)
  await writeFile(file(folder), renderBrief(brief))
  if (!(await readSnapshot(folder))) {
    const colors = list(brief.colors, (k, v) => `${k} ${v}`)
    const fonts = list(
      Object.fromEntries(Object.entries(brief.typography).map(([k, t]) => [k, t.family])),
      (k, v) => `${k} ${v}`,
    )
    if (colors) await appendDesignNote(folder, `colors: ${colors}`)
    if (fonts) await appendDesignNote(folder, `fonts: ${fonts}`)
  }
  if (brief.motion.pace) await appendDesignNote(folder, `pace: ${brief.motion.pace}`)
  await store.appendDecision(id, `Applied design brief "${brief.name}"`)
  return notices
}

/** The line the chat shows once, when it opens a generation that started from a brief. */
export async function appliedNotice(
  folder: string,
  choices: AudioChoices,
  kind: Kind,
): Promise<string | undefined> {
  const text = await readAppliedBrief(folder)
  const parsed = text ? parseBrief(text) : undefined
  if (!parsed?.ok) return undefined
  const { notices } = planBrief(parsed.brief, choices, kind)
  const left = notices.length ? ` Left out: ${notices.join(' ')}` : ''
  return `Design brief "${parsed.brief.name}" applied: colours, fonts and pace carry over; layout and length follow this destination.${left}`
}
