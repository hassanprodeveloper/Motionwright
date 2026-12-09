import { z } from 'zod'
import { Fact, MAX_PLATFORM_GUIDE_CHARS, PlatformPack } from '@shared/platform'

export type LoadedPack = { pack: PlatformPack; guide: string; facts: Fact[] }
type Raw = { pack?: string; guide?: string; facts?: string }

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

/** The pack in one folder, or the reason it cannot be used. */
function parseFolder(folder: string, { pack, guide, facts }: Raw): LoadedPack | string {
  if (pack === undefined) return 'no pack.json'
  if (!guide?.trim()) return 'no guide.md'
  if (facts === undefined) return 'no facts.json'
  const p = PlatformPack.safeParse(parseJson(pack))
  if (!p.success) return p.error.issues[0]?.message ?? 'invalid pack.json'
  if (p.data.id !== folder) return `id "${p.data.id}" differs from the folder`
  const f = z.array(Fact).safeParse(parseJson(facts))
  if (!f.success) return `invalid facts.json: ${f.error.issues[0]?.message ?? 'unreadable'}`
  return { pack: p.data, guide: guide.trim().slice(0, MAX_PLATFORM_GUIDE_CHARS), facts: f.data }
}

/**
 * Builds the platform packs from raw files keyed by path (`.../<id>/{pack.json,guide.md,facts.json}`).
 * Knowledge is text and must never break the app (ADR 0003): a bad pack is skipped with a logged reason.
 */
export function loadPlatformPacks(
  files: Record<string, string>,
  log: (message: string) => void,
): LoadedPack[] {
  const folders = new Map<string, Raw>()
  for (const [path, text] of Object.entries(files)) {
    const parts = path.split('/')
    const name = parts.at(-1)
    const folder = parts.at(-2)
    if (!folder) continue
    const key =
      name === 'pack.json'
        ? 'pack'
        : name === 'guide.md'
          ? 'guide'
          : name === 'facts.json'
            ? 'facts'
            : undefined
    if (!key) continue
    folders.set(folder, { ...folders.get(folder), [key]: text })
  }
  const loaded: LoadedPack[] = []
  for (const [folder, raw] of folders) {
    const result = parseFolder(folder, raw)
    if (typeof result === 'string') log(`Platform pack "${folder}" skipped: ${result}`)
    else loaded.push(result)
  }
  return loaded.sort((a, b) => a.pack.name.localeCompare(b.pack.name))
}
