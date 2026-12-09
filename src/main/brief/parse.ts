import { parse as parseYaml } from 'yaml'
import { MusicSetting } from '@shared/library'
import { BRIEF_MAX, BRIEF_VERSION, DesignBrief, NOTE_LINE_MAX } from '@shared/design-brief'
import { DestinationId, Kind } from '@shared/presets/schema'
import { cleanText } from '../research/sanitize'
import { H } from './render'
import { sectionsOf, keyValues } from './sections'
import { asRecord, colorsOf, motionOf, str, typographyOf } from './tokens'

export type ParseResult =
  { ok: true; brief: DesignBrief; notices: string[] } | { ok: false; errors: string[] }

const linesOf = (text: string, prefix: string): string[] =>
  text
    .split('\n')
    .filter((l) => l.toLowerCase().startsWith(`- ${prefix.toLowerCase()}:`))
    .map((l) => cleanText(l.slice(prefix.length + 3), NOTE_LINE_MAX))
    .filter(Boolean)
    .slice(0, 8)

/** Reads a design brief. Never throws; a brief from another tool or person is data and is checked field by field. */
export function parseBrief(markdown: string): ParseResult {
  if (markdown.length > BRIEF_MAX)
    return { ok: false, errors: [`The brief is longer than ${BRIEF_MAX} characters.`] }
  const match = /^\s*---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(markdown)
  if (!match)
    return { ok: false, errors: ['The brief needs a front matter block between --- lines.'] }
  let front: Record<string, unknown>
  try {
    front = asRecord(parseYaml(match[1] ?? ''))
  } catch (e) {
    return {
      ok: false,
      errors: [`The front matter is not valid YAML: ${(e as Error).message.split('\n')[0]}`],
    }
  }
  const version = front['motionwright'] ?? BRIEF_VERSION
  if (version !== BRIEF_VERSION)
    return {
      ok: false,
      errors: [
        `Brief version ${String(version)} is not supported (this app reads version ${BRIEF_VERSION}).`,
      ],
    }

  const notices: string[] = []
  const sec = sectionsOf(match[2] ?? '')
  const audio = keyValues(sec.get(H.audio) ?? '')
  const source = keyValues(sec.get(H.source) ?? '')
  const voice = /^(\S+?)(?: \(speed ([\d.]+)\))?$/.exec(audio.get('voice') ?? '')
  const music = MusicSetting.safeParse(audio.get('music') ?? null)
  if (audio.has('music') && !music.success)
    notices.push('The music setting was left out (not a known form).')
  const known: string[] = Object.values(H)
  const other = [
    sec.get(H.other) ?? '',
    ...[...sec].filter(([h]) => !known.includes(h)).map(([h, t]) => `${h}: ${t}`),
  ]
    .filter(Boolean)
    .join(' ')
  const dosText = sec.get(H.dos) ?? ''

  const result = DesignBrief.safeParse({
    version: BRIEF_VERSION,
    name: cleanText(str(front['name']) ?? 'Pasted design', 80) || 'Pasted design',
    colors: colorsOf(front['colors'], notices),
    typography: typographyOf(front['typography'], notices),
    motion: motionOf(front['motion']),
    layout: cleanText(sec.get(H.layout) ?? '', 400),
    audio: {
      voice: voice?.[1] ? { id: voice[1], speed: Number(voice[2] ?? 1) || 1 } : null,
      music: music.success ? music.data : null,
      captions: audio.get('captions') === 'on',
    },
    style: source.get('style') ? cleanText(source.get('style') ?? '', 60) : null,
    source: {
      kind: Kind.safeParse(source.get('kind')).data,
      destination: DestinationId.safeParse(source.get('destination')).data,
      brandKit: source.get('brand kit') ? cleanText(source.get('brand kit') ?? '', 60) : null,
      ...(source.get('app version')
        ? { appVersion: cleanText(source.get('app version') ?? '', 20) }
        : {}),
      ...(source.get('created') ? { created: cleanText(source.get('created') ?? '', 30) } : {}),
    },
    notes: {
      overview: cleanText(sec.get(H.overview) ?? '', 600),
      tone: cleanText(sec.get(H.tone) ?? '', 300),
      dos: linesOf(dosText, 'Do'),
      donts: linesOf(dosText, "Don't"),
      other: cleanText(other, 600),
    },
  })
  if (!result.success)
    return {
      ok: false,
      errors: result.error.issues.map((i) => `${i.path.join('.') || 'brief'}: ${i.message}`),
    }
  return { ok: true, brief: result.data, notices }
}
