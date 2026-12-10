import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { agentTools } from '@shared/agent-tools'
import type { MessageBlock } from '@shared/blocks'
import type { ToolHost, ToolResult } from '../agent/port'
import { askQuestions } from '../agent/tools-questions'
import type { FontGate } from '../fonts/gate'
import { useFont } from './tools-font'
import { checkFonts, ownFonts } from './tools-fonts'
import { auditLogo, proposeLogo } from './tools-logo'
import { suggestPalette } from './tools-palette'
import { createSiteTool } from './tools-site'
import { tintScaleTool } from './tools-tint'
import type { SiteReader } from './tools-site'
import { paletteOf } from './palette'
import { proposeKit } from './propose'
import type { ProposeContext } from './propose'
import type { BrandSessionStore } from './store'

type Deps = {
  id: string
  store: BrandSessionStore
  add: (block: MessageBlock) => Promise<void>
  patch: (blockId: string, patch: Record<string, unknown>) => Promise<void>
  isResearchOn: () => Promise<boolean>
  /** Text the user wrote in this session's chat (messages and form answers). */
  userTexts: () => Promise<string[]>
  knownStyles: readonly string[]
  reader: SiteReader
  signal: AbortSignal
  /** The usable-font check (spec 048, task 7); without it a font is not checked. */
  fonts?: Pick<FontGate, 'ensure'> & Partial<Pick<FontGate, 'check'>>
}

const fail = (error: string): ToolResult => ({ ok: false, error })
const ok = (message: string): ToolResult => ({ ok: true, message })
/** The agent tools of the generation scope that a brand kit session refuses (spec 012). */
const GENERATION_ONLY = new Set([
  'write_files',
  'render',
  'make_voiceover',
  'make_music',
  'update_settings',
  'show_plan',
  'open_panel',
  'record_feedback',
  'search_web',
  'fetch_page',
  'ask_brand_basics',
])

/** The tool host of one brand kit turn: chat blocks, the three brand tools, and a refusal for the rest. */
export function createBrandTools(d: Deps): Pick<ToolHost, 'call'> {
  const siteTool = createSiteTool(d)
  return {
    call: async (name, raw): Promise<ToolResult> => {
      if (GENERATION_ONLY.has(name)) return fail('Not available while making a brand kit')
      if (!Object.hasOwn(agentTools, name)) return fail(`Unknown tool: ${name}`)
      const parsed = agentTools[name as keyof typeof agentTools].safeParse(raw)
      if (!parsed.success) return fail(z.prettifyError(parsed.error))
      switch (name) {
        case 'show_form': {
          const i = agentTools.show_form.parse(raw)
          await d.add({
            type: 'form',
            id: randomUUID(),
            title: i.title,
            fields: i.fields,
            submitLabel: i.submitLabel,
            isSubmitted: false,
          })
          return ok('Form shown. Wait for the user to submit it.')
        }
        case 'show_choices': {
          const i = agentTools.show_choices.parse(raw)
          await d.add({
            type: 'choices',
            id: randomUUID(),
            prompt: i.prompt,
            options: i.options,
            allowMultiple: i.allowMultiple,
          })
          return ok('Choices shown. Wait for the user to answer.')
        }
        case 'ask_questions':
          return askQuestions(
            { id: d.id, store: d.store, emit: d.add },
            agentTools.ask_questions.parse(raw),
          )
        case 'audit_logo':
          return auditLogo(d, agentTools.audit_logo.parse(raw).svg)
        case 'propose_logo':
          return proposeLogo(d, agentTools.propose_logo.parse(raw))
        case 'use_font':
          return useFont(d, agentTools.use_font.parse(raw))
        case 'suggest_palette':
          return suggestPalette(d, agentTools.suggest_palette.parse(raw), await proposeContext(d))
        case 'tint_scale':
          return tintScaleTool(d, agentTools.tint_scale.parse(raw), await proposeContext(d))
        case 'record_decision':
          await d.store.appendDecision(d.id, agentTools.record_decision.parse(raw).text)
          return ok('Decision recorded.')
        case 'analyze_logo':
          return analyze(d)
        case 'read_site_brand':
          return siteTool(agentTools.read_site_brand.parse(raw).url)
        case 'propose_kit': {
          const patch = agentTools.propose_kit.parse(raw).patch
          const ctx = await proposeContext(d)
          const out = proposeKit(patch, {
            ...ctx,
            fontChecks: await checkFonts(d, patch.fonts, patch.name ?? ctx.draft.name ?? ''),
            ownFonts: await ownFonts(d, ctx.draft),
          })
          if (!out.ok) return fail(out.error)
          await d.store.writeDraft(d.id, out.draft)
          return ok(out.message)
        }
        default:
          return fail(`Unknown tool: ${name}`)
      }
    },
  }
}

/** What counts as a given colour right now: the draft, the logo, the site, the user's words and generated palettes. */
async function proposeContext(d: Deps): Promise<ProposeContext> {
  return {
    draft: await d.store.readDraft(d.id),
    swatches: await d.store.readSwatches(d.id),
    site: await d.store.readSite(d.id),
    userTexts: await d.userTexts(),
    knownStyles: d.knownStyles,
    generated: (await d.store.readPalettes(d.id)).flatMap((p) => p.swatches.map((s) => s.hex)),
  }
}

async function analyze(d: Deps): Promise<ToolResult> {
  const raster = await d.store.latestRaster(d.id)
  if (!raster) return fail('No logo attached yet. Ask the user to add one.')
  const out = await paletteOf(raster)
  if (!out.ok) return fail(out.error)
  await d.store.writeSwatches(d.id, out.swatches)
  const rows = out.swatches.map((s) => `${s.hex} (${Math.round(s.share * 100)}%, ${s.role})`)
  return ok(
    `Logo colours, largest first: ${rows.join(', ')}. Logo size ${out.width} x ${out.height} pixels.`,
  )
}
