import MiniSearch from 'minisearch'
import type { ToolManifest } from '@shared/tools/manifest'

/**
 * MiniSearch (MIT) index over tool manifests (spec 048 Design): name words ×3, keywords ×2,
 * summary ×1.5, examples ×1; prefix and fuzzy (0.2) matching; filler words ignored.
 */

type Doc = {
  id: string
  pack: string
  nameWords: string
  keywords: string
  summary: string
  examples: string
}

/** Words that say nothing about which tool is wanted. */
const STOP_WORDS = new Set(
  (
    'a an the and or but of for to in on at by with from into onto about as is are be it its this that ' +
    'these those my me our your you i we us can could would should will please just some any so do does ' +
    'make get give want need let lets im'
  ).split(' '),
)

const processTerm = (term: string): string | null => {
  const t = term.toLowerCase().replace(/[’']/g, '')
  return t.length < 2 || STOP_WORDS.has(t) ? null : t
}

const toDoc = (m: ToolManifest): Doc => ({
  id: m.name,
  pack: m.pack,
  nameWords: m.name.split('_').join(' '),
  keywords: m.keywords.join(' '),
  summary: m.summary,
  examples: m.examples.join(' \n '),
})

export type ToolSearchIndex = {
  /** Tool names best first, optionally only from one pack. */
  search: (query: string, pack?: string) => string[]
}

export function createSearchIndex(manifests: readonly ToolManifest[]): ToolSearchIndex {
  const mini = new MiniSearch<Doc>({
    fields: ['nameWords', 'keywords', 'summary', 'examples'],
    storeFields: ['pack'],
    processTerm,
    searchOptions: {
      boost: { nameWords: 3, keywords: 2, summary: 1.5, examples: 1 },
      prefix: true,
      fuzzy: 0.2,
    },
  })
  mini.addAll(manifests.map(toDoc))
  return {
    search: (query, pack) =>
      mini
        .search(query, pack ? { filter: (r) => r['pack'] === pack } : {})
        .map((r) => String(r.id)),
  }
}
