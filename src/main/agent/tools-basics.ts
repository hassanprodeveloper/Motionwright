import { randomUUID } from 'node:crypto'
import { agentTools } from '@shared/agent-tools'
import type { MessageBlock } from '@shared/blocks'
import { BRAND_BASICS_ID, brandBasicsForm, brandFromBasics } from '../brand/basics'
import { refusal, unsupported } from '../brand/evidence'
import type { BrandWiring } from '../brand/port'
import { readSnapshot } from '../brand/snapshot'
import { attachBasics } from '../chat/apply-brand'
import { readSiteCues } from '../chat/site-brand'
import { supersedeOpen } from '../chat/supersede'
import { userTextsOf } from '../chat/user-texts'
import type { GenerationStore } from '../generations/store'
import type { ToolResult } from './port'

type Deps = {
  id: string
  store: GenerationStore
  emit: (b: MessageBlock) => Promise<void>
  patch?: (blockId: string, p: Record<string, unknown>) => Promise<void>
  brand?: BrandWiring
  siteBrand?: (url: string) => Promise<ToolResult>
}

const fail = (error: string): ToolResult => ({ ok: false, error })
const isBasics = (b: MessageBlock): boolean => b.id.startsWith(BRAND_BASICS_ID)

/** ask_brand_basics, apply_brand and read_site_brand of a generation (spec 024): infer first, never invent. */
export function createBasicsTools({ id, store, emit, patch, brand, siteBrand }: Deps) {
  const evidence = async () => ({
    userTexts: await userTextsOf(store, id),
    site: await readSiteCues(store.folder(id)),
  })
  const supersede = async (): Promise<void> => {
    if (patch) await supersedeOpen(store, (_g, b, p) => patch(b, p), id, isBasics)
  }
  return {
    read: (raw: unknown): Promise<ToolResult> | ToolResult => {
      const { url } = agentTools.read_site_brand.parse(raw)
      return siteBrand ? siteBrand(url) : fail('Reading a site is not available.')
    },
    ask: async (raw: unknown): Promise<ToolResult> => {
      const { defaults, note } = agentTools.ask_brand_basics.parse(raw)
      if (await readSnapshot(store.folder(id)))
        return fail(
          'A brand kit is already attached. Use it; do not ask again. Use apply_brand to change it.',
        )
      const ev = await evidence()
      const bad = defaults ? unsupported(defaults, ev) : []
      if (bad.length) return fail(refusal(bad, ev))
      const open = (await store.readChat(id)).some(
        (b) => isBasics(b) && b.type === 'form' && !b.isSubmitted && !b.superseded,
      )
      if (open && !defaults)
        return fail('The brand basics form is already open. Do not show it again; carry on.')
      await supersede()
      await emit(brandBasicsForm(`${BRAND_BASICS_ID}-${randomUUID()}`, defaults, note))
      return {
        ok: true,
        message:
          'Form shown, prefilled with what you gave. It is optional: the user may confirm it or answer in the message box. Continue without waiting if you can.',
      }
    },
    apply: async (raw: unknown): Promise<ToolResult> => {
      const { values, save } = agentTools.apply_brand.parse(raw)
      const ev = await evidence()
      const bad = unsupported(values, ev)
      if (bad.length) return fail(refusal(bad, ev))
      if (!brand) return fail('Brand is not available.')
      const basics = brandFromBasics({ ...values, save })
      if (!basics.ok)
        return fail(
          `${basics.error} If a value is unknown, call ask_brand_basics with the values you have.`,
        )
      await attachBasics(id, basics, { store, brand })
      await supersede()
      return { ok: true, message: 'Brand applied to this generation. Do not ask for it again.' }
    },
  }
}
