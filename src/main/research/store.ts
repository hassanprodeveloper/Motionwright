import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PageRecord, ResearchRecord } from '@shared/research'
import type { SearchResult } from '@shared/research'

export const normaliseQuery = (q: string): string => q.toLowerCase().replace(/\s+/g, ' ').trim()

const hash = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 24)

/** Compare addresses without the fragment and without a lone trailing slash. */
const key = (url: string): string => {
  try {
    const u = new URL(url)
    u.hash = ''
    return u.href.replace(/\/$/, '')
  } catch {
    return url
  }
}

/** Web addresses written in a text, without trailing punctuation. */
export const urlsIn = (text: string): string[] =>
  [...text.matchAll(/https?:\/\/[^\s<>"')\]]+/gi)].map((m) => m[0].replace(/[.,;:!?]+$/, ''))

/**
 * Saved research of a generation (spec 011): `<generation>/research/<hash>.json` for searches and
 * `research/pages/<hash>.json` for pages. A damaged file counts as not saved.
 */
export function createResearchStore(folderOf: (id: string) => string) {
  const searchDir = (id: string): string => join(folderOf(id), 'research')
  const pageDir = (id: string): string => join(searchDir(id), 'pages')
  let lastAt = 0
  const now = (): string => {
    lastAt = Math.max(Date.now(), lastAt + 1)
    return new Date(lastAt).toISOString()
  }

  const readJson = async <T>(
    file: string,
    parse: (raw: unknown) => T | undefined,
  ): Promise<T | undefined> => {
    try {
      return parse(JSON.parse(await readFile(file, 'utf8')))
    } catch {
      return undefined
    }
  }
  const searches = async (id: string): Promise<ResearchRecord[]> => {
    let names: string[]
    try {
      names = (await readdir(searchDir(id))).filter((n) => n.endsWith('.json'))
    } catch {
      return []
    }
    const all = await Promise.all(
      names.map((n) =>
        readJson(join(searchDir(id), n), (r) => {
          const p = ResearchRecord.safeParse(r)
          return p.success ? p.data : undefined
        }),
      ),
    )
    return all.flatMap((r) => (r ? [r] : []))
  }
  const pages = async (id: string): Promise<PageRecord[]> => {
    let names: string[]
    try {
      names = (await readdir(pageDir(id))).filter((n) => n.endsWith('.json'))
    } catch {
      return []
    }
    const all = await Promise.all(
      names.map((n) =>
        readJson(join(pageDir(id), n), (r) => {
          const p = PageRecord.safeParse(r)
          return p.success ? p.data : undefined
        }),
      ),
    )
    return all.flatMap((r) => (r ? [r] : []))
  }

  return {
    findSearch: (id: string, query: string): Promise<ResearchRecord | undefined> =>
      readJson(join(searchDir(id), `${hash(normaliseQuery(query))}.json`), (r) => {
        const p = ResearchRecord.safeParse(r)
        return p.success ? p.data : undefined
      }),
    saveSearch: async (id: string, query: string, results: SearchResult[]): Promise<void> => {
      await mkdir(searchDir(id), { recursive: true })
      const record: ResearchRecord = { query, at: now(), results }
      await writeFile(
        join(searchDir(id), `${hash(normaliseQuery(query))}.json`),
        JSON.stringify(record),
      )
    },
    /** The last queries of this generation, newest first, as plain text. */
    lastQueries: async (id: string, count: number): Promise<string[]> =>
      (await searches(id))
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, count)
        .map((r) => r.query),
    findPage: (id: string, url: string): Promise<PageRecord | undefined> =>
      readJson(join(pageDir(id), `${hash(key(url))}.json`), (r) => {
        const p = PageRecord.safeParse(r)
        return p.success ? p.data : undefined
      }),
    savePage: async (
      id: string,
      page: { url: string; title: string; markdown: string },
    ): Promise<void> => {
      await mkdir(pageDir(id), { recursive: true })
      const record: PageRecord = { ...page, at: now() }
      await writeFile(join(pageDir(id), `${hash(key(page.url))}.json`), JSON.stringify(record))
    },
    /** True when the address is in this generation's saved results or saved pages (for opening it). */
    hasSource: async (id: string, url: string): Promise<boolean> => {
      const wanted = key(url)
      const found = (await searches(id)).some((r) => r.results.some((s) => key(s.url) === wanted))
      return found || (await pages(id)).some((p) => key(p.url) === wanted)
    },
    /** fetch_page may read only an address search returned here or the user wrote in the chat. */
    isAllowedAddress: async (
      id: string,
      url: string,
      userTexts: readonly string[],
    ): Promise<boolean> => {
      const wanted = key(url)
      if (userTexts.some((t) => urlsIn(t).some((u) => key(u) === wanted))) return true
      return (await searches(id)).some((r) => r.results.some((s) => key(s.url) === wanted))
    },
  }
}
export type ResearchStore = ReturnType<typeof createResearchStore>
