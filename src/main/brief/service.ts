import type { BriefCheck, DesignBrief } from '@shared/design-brief'
import type { GenerationStore } from '../generations/store'
import type { AudioChoices } from '../library/choices'
import { applyBrief } from './apply'
import { parseBrief } from './parse'
import { buildBriefFor } from './state'

export type BriefService = {
  build: (id: string) => Promise<string>
  /** Opens the save dialog; false when the user cancels. */
  /** `markdown` is the text the user edited in the dialog; without it the brief is built again. */
  save: (id: string, markdown?: string) => Promise<boolean>
  validate: (markdown: string) => BriefCheck
  /** Parses or throws an Error that says which part failed. Nothing is changed. */
  check: (markdown: string) => DesignBrief
  /** Applies a brief to a generation and returns what was left out. Throws when the brief is invalid. */
  apply: (id: string, markdown: string) => Promise<string[]>
}

type Deps = {
  store: GenerationStore
  choices: () => Promise<AudioChoices>
  appVersion: string
  /** Writes text to a file the user picks (main's save dialog); false when cancelled. */
  saveText: (defaultName: string, text: string) => Promise<boolean>
  isBusy?: (id: string) => boolean
}

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`

const summaryOf = (b: DesignBrief): string =>
  [
    count(Object.keys(b.colors).length, 'colour'),
    count(new Set(Object.values(b.typography).map((t) => t.family)).size, 'font'),
    ...(b.motion.pace ? [`${b.motion.pace} pace`] : []),
  ].join(', ')

export function createBriefService(d: Deps): BriefService {
  const check = (markdown: string): DesignBrief => {
    const r = parseBrief(markdown)
    if (!r.ok) throw new Error(r.errors.join(' '))
    return r.brief
  }
  return {
    build: (id) => buildBriefFor(d.store, id, d.appVersion),
    save: async (id, markdown) => {
      const title = (await d.store.get(id))?.title ?? 'Design'
      const safe = title.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'Design'
      return d.saveText(
        `${safe} design.md`,
        markdown ?? (await buildBriefFor(d.store, id, d.appVersion)),
      )
    },
    validate: (markdown) => {
      const r = parseBrief(markdown)
      return r.ok
        ? {
            ok: true,
            errors: [],
            summary: `${r.brief.name}: ${summaryOf(r.brief)}`,
            name: r.brief.name,
          }
        : { ok: false, errors: r.errors, summary: '' }
    },
    check,
    apply: async (id, markdown) => {
      if (d.isBusy?.(id))
        throw new Error('A turn is running for this generation. Wait until it ends.')
      return applyBrief(d.store, id, check(markdown), await d.choices())
    },
  }
}
