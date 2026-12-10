import { extname } from 'node:path'
import { ELEMENT_NAME_MAX } from '@shared/elements'
import type { ElementKind } from '@shared/elements'
import { ELEMENT_KIND_LABEL, IMPORT_RULES, MAX_AUDIO_MINUTES } from '@shared/assets/library'
import { sniffImage } from '../assets/sniff'

/** What main learns about a media file (ffprobe, W6's audio pack provides it). */
export type Probe = (
  file: string,
) => Promise<{ seconds: number; hasAudio: boolean; hasVideo: boolean }>

export type FileFacts = {
  /** The name the user knows (file name). */
  name: string
  bytes: number
  /** First bytes of the file, enough to sniff an image or font type (the whole file for an svg). */
  head: Buffer
}

export type RuleResult = { ok: true; seconds?: number } | { ok: false; reason: string }

const MIME_OF_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

const listOf = (items: readonly string[]): string =>
  items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items.at(-1) ?? ''}` : (items[0] ?? '')

/** True when the bytes are what the extension says (images, svg, fonts); audio and video are probed. */
function bytesMatch(ext: string, head: Buffer): boolean {
  if (ext === 'svg') {
    // trimStart also drops a byte-order mark.
    const text = head.toString('utf8').trimStart()
    return /^<(svg|\?xml)/i.test(text) && !/<script/i.test(text)
  }
  if (ext in MIME_OF_EXT) return sniffImage(head)?.mime === MIME_OF_EXT[ext]
  const magic = head.toString('latin1', 0, 4)
  if (ext === 'ttf') return magic === '\x00\x01\x00\x00' || magic === 'true'
  if (ext === 'otf') return magic === 'OTTO'
  if (ext === 'woff2') return magic === 'wOF2'
  return true
}

/**
 * Whether a file may join the library as `kind` (IMPORT_RULES, MAX_AUDIO_MINUTES). Checks the extension,
 * the size, the bytes for images, logos and fonts (an svg must start with `<svg` or `<?xml`, never contain
 * `<script`), and for voice, music and video the probe (has audio, length). A refusal has a plain reason
 * naming the file and the allowed types; it never throws.
 */
export const checkImport = async (
  kind: ElementKind,
  file: FileFacts,
  probe: () => ReturnType<Probe>,
): Promise<RuleResult> => {
  const rule = IMPORT_RULES[kind]
  const ext = extname(file.name).slice(1).toLowerCase()
  const label = ELEMENT_KIND_LABEL[kind].toLowerCase()
  if (!rule.extensions.includes(ext))
    return {
      ok: false,
      reason: `"${file.name}" is not ${kind === 'image' ? 'an' : 'a'} ${label}. Use ${listOf(rule.extensions)}.`,
    }
  if (file.bytes > rule.maxBytes)
    return {
      ok: false,
      reason: `"${file.name}" is larger than ${String(Math.round(rule.maxBytes / 1024 ** 2))} MB.`,
    }
  if (!bytesMatch(ext, file.head))
    return { ok: false, reason: `"${file.name}" is not a valid ${ext} file.` }
  if (kind !== 'voice' && kind !== 'music' && kind !== 'video') return { ok: true }
  try {
    const facts = await probe()
    if (kind === 'video' && !facts.hasVideo)
      return { ok: false, reason: `"${file.name}" has no video in it.` }
    if (kind !== 'video' && !facts.hasAudio)
      return { ok: false, reason: `"${file.name}" has no sound in it.` }
    if (kind !== 'video' && facts.seconds > MAX_AUDIO_MINUTES[kind] * 60)
      return {
        ok: false,
        reason: `"${file.name}" is longer than ${String(MAX_AUDIO_MINUTES[kind])} minutes.`,
      }
    return { ok: true, seconds: Math.max(facts.seconds, 0.1) }
  } catch {
    return { ok: false, reason: `"${file.name}" could not be read as ${label}.` }
  }
}

/** The element name from a file name: no extension, trimmed, at most 60 characters, "Untitled" if empty. */
export const nameFromFile = (fileName: string): string =>
  fileName
    .replace(/\.[^.]*$/, '')
    .trim()
    .slice(0, ELEMENT_NAME_MAX)
    .trim() || 'Untitled'
