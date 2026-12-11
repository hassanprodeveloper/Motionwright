/** The font families installed on this computer, read once and cached; `refresh` reads them again (spec 048, task 7). */
export type SystemFonts = {
  /** Sorted, unique family names. */
  list: (refresh?: boolean) => Promise<string[]>
  /** True when the family is installed (case does not matter). */
  has: (family: string) => Promise<boolean>
}

/** The names a reader returns can be quoted or padded, and one family appears once per style. */
export function cleanFamilies(raw: readonly string[]): string[] {
  const seen = new Map<string, string>()
  for (const r of raw) {
    const name = r
      .trim()
      .replace(/^["']+|["']+$/g, '')
      .trim()
    if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

/** `read` is the platform reader (the `font-list` package in the app). A failed read is an empty list, not an error. */
export function createSystemFonts(read: () => Promise<readonly string[]>): SystemFonts {
  let cache: Promise<string[]> | undefined
  const list = (refresh = false): Promise<string[]> => {
    if (!cache || refresh) cache = read().then(cleanFamilies, () => [])
    return cache
  }
  return {
    list,
    has: async (family) => {
      const want = family.trim().toLowerCase()
      return (await list()).some((f) => f.toLowerCase() === want)
    },
  }
}
