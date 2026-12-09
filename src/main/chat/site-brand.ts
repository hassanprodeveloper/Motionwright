import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { MessageBlock } from '@shared/blocks'
import { SiteCues } from '@shared/brand-session'
import type { Candidate } from '@shared/brand-session'
import type { ToolResult } from '../agent/port'
import { createSiteReader } from '../brand-session/site-read'
import { createSiteTool } from '../brand-session/tools-site'
import type { SiteReader } from '../brand-session/tools-site'
import type { GenerationStore } from '../generations/store'
import type { GuardedGet } from '../research/guarded-get'
import { userTextsOf } from './user-texts'

/** Pages about a project on a code host describe the host, not the project (spec 024). */
const CODE_HOSTS = /(^|\.)(github\.com|gitlab\.com|bitbucket\.org|codeberg\.org|sourceforge\.net)$/i

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

const file = (dir: string): string => join(dir, 'site-brand.json')

/** The cues of the last site this generation read, or null. */
export async function readSiteCues(dir: string): Promise<SiteCues | null> {
  try {
    return SiteCues.parse(JSON.parse(await readFile(file(dir), 'utf8')))
  } catch {
    return null
  }
}

/** A reader whose logo candidates are dropped: a generation uses colours and fonts only. */
export const createGenerationSiteReader = (get: GuardedGet): SiteReader =>
  createSiteReader({
    get,
    addCandidate: async (c): Promise<Candidate> => ({
      id: randomUUID(),
      kind: c.kind,
      file: '',
      previewUrl: '',
    }),
  })

type Deps = {
  id: string
  store: GenerationStore
  reader: SiteReader
  isResearchOn: () => Promise<boolean>
  /** True when an earlier search or page read of this chat returned the address. */
  isSource: (url: string) => Promise<boolean>
  noticeShown: () => Promise<boolean>
  add: (b: MessageBlock) => Promise<void>
  patch: (blockId: string, p: Record<string, unknown>) => Promise<void>
  signal: AbortSignal
}

/** read_site_brand for a generation: an address the user wrote or a search returned (spec 024). */
export function createGenerationSiteTool(d: Deps): (url: string) => Promise<ToolResult> {
  let extra: string[] = []
  const tool = createSiteTool({
    id: d.id,
    store: {
      noticeShown: async () => d.noticeShown(),
      markNotice: async () => undefined,
      writeSite: async (_id, cues) => writeFile(file(d.store.folder(d.id)), JSON.stringify(cues)),
    },
    add: d.add,
    patch: d.patch,
    isResearchOn: d.isResearchOn,
    userTexts: async () => [...(await userTextsOf(d.store, d.id)), ...extra],
    reader: d.reader,
    signal: d.signal,
  })
  return async (url) => {
    extra = (await d.isSource(url)) ? [url] : []
    const r = await tool(url)
    if (!r.ok) return r
    const host = hostOf(url)
    return host && CODE_HOSTS.test(host)
      ? {
          ok: true,
          message: `${r.message}\nWarning: ${host} is a code host. These cues describe the host's own page, not the project. Do not use them as the project's brand: look for the project's own website or ask the user.`,
        }
      : r
  }
}
