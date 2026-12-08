import { MAX_GUIDE_CHARS, StylePack } from '@shared/style'

export type Style = { pack: StylePack; guide: string }
type Raw = { pack?: string; guide?: string }

/** The style in one folder, or the reason it cannot be used. */
function parseFolder(folder: string, { pack, guide }: Raw): Style | string {
  if (pack === undefined) return 'no pack.json'
  if (!guide?.trim()) return 'no guide.md'
  let raw: unknown
  try {
    raw = JSON.parse(pack)
  } catch {
    return 'pack.json is not valid JSON'
  }
  const parsed = StylePack.safeParse(raw)
  if (!parsed.success) return parsed.error.issues[0]?.message ?? 'invalid pack.json'
  if (parsed.data.id !== folder) return `id "${parsed.data.id}" differs from the folder`
  return { pack: parsed.data, guide: guide.trim().slice(0, MAX_GUIDE_CHARS) }
}

/**
 * Builds the styles from raw files keyed by path (`.../<id>/pack.json` and `.../<id>/guide.md`).
 * Knowledge is text and must never break the build (ADR 0003): a bad pack is skipped with a logged reason.
 */
export function loadStyles(files: Record<string, string>, log: (message: string) => void): Style[] {
  const folders = new Map<string, Raw>()
  for (const [path, text] of Object.entries(files)) {
    const parts = path.split('/')
    const name = parts.at(-1)
    const folder = parts.at(-2)
    if (!folder || (name !== 'pack.json' && name !== 'guide.md')) continue
    const entry = folders.get(folder) ?? {}
    if (name === 'pack.json') entry.pack = text
    else entry.guide = text
    folders.set(folder, entry)
  }
  const styles: Style[] = []
  for (const [folder, raw] of folders) {
    const result = parseFolder(folder, raw)
    if (typeof result === 'string') log(`Style pack "${folder}" skipped: ${result}`)
    else styles.push(result)
  }
  return styles.sort((a, b) => a.pack.name.localeCompare(b.pack.name))
}
