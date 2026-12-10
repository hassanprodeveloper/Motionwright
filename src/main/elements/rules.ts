import type { ElementKind } from '@shared/elements'
import { todo } from '../assets/pending'

/** What main learns about a media file (ffprobe, W6's audio pack provides it). */
export type Probe = (
  file: string,
) => Promise<{ seconds: number; hasAudio: boolean; hasVideo: boolean }>

export type FileFacts = {
  /** The name the user knows (file name). */
  name: string
  bytes: number
  /** First bytes of the file, enough to sniff an image or font type. */
  head: Buffer
}

export type RuleResult = { ok: true; seconds?: number } | { ok: false; reason: string }

/**
 * Whether a file may join the library as `kind` (IMPORT_RULES, MAX_AUDIO_MINUTES). Checks the extension,
 * the size, the bytes for images, logos and fonts (an svg must start with `<svg` or `<?xml`, never contain
 * `<script`), and for voice, music and video the probe (has audio, length). A refusal has a plain reason
 * naming the file and the allowed types; it never throws.
 */
export const checkImport = (
  kind: ElementKind,
  file: FileFacts,
  probe: () => ReturnType<Probe>,
): Promise<RuleResult> => todo('checkImport', kind, file, probe)

/** The element name from a file name: no extension, trimmed, at most 60 characters, "Untitled" if empty. */
export const nameFromFile = (fileName: string): string => todo('nameFromFile', fileName)
