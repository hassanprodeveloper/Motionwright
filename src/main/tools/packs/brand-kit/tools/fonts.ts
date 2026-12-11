import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { UseFontInput } from '@shared/brand-font'
import { FontCategory } from '@shared/fonts'
import type { FontOption } from '@shared/fonts'
import { CATALOGUE, catalogueEntry } from '../../../../fonts/catalogue'
import { createOptionRegistry } from '../../../../brand/options'
import { defineTool } from '../../../types'
import type { ToolDefinition } from '../../../types'
import { chooseFont } from '../choices'
import { brandSuggestFonts, brandUseFont } from '../manifest-palette'
import { choiceDepsOf } from '../ports'
import type { BrandPorts } from '../ports'
import { announceSaved, savedPortsOf } from '../saved'

const MAX_FONTS = 8

export const SuggestFontsInput = z.strictObject({
  families: z
    .array(z.string().trim().min(1).max(60))
    .max(MAX_FONTS)
    .optional()
    .describe('Family names: catalogue families, installed fonts or fonts the user added.'),
  category: FontCategory.optional().describe('List catalogue families of this style instead.'),
  count: z.number().int().min(1).max(MAX_FONTS).default(6),
})

/** brand_suggest_fonts: a font card whose Use buttons carry candidate ids; nothing is downloaded yet. */
export const brandSuggestFontsTool = (ports: BrandPorts): ToolDefinition =>
  defineTool({
    manifest: brandSuggestFonts,
    input: SuggestFontsInput,
    run: async ({ families, category, count }, ctx) => {
      const options: FontOption[] = []
      const unknown: string[] = []
      for (const name of families ?? []) {
        const entry = catalogueEntry(name)
        if (entry) {
          options.push({
            id: randomUUID(),
            family: entry.family,
            source: 'catalogue',
            category: entry.category,
            licence: entry.licence,
          })
        } else if (await ports.system.has(name))
          options.push({ id: randomUUID(), family: name, source: 'installed' })
        else if (await ports.library.find(name))
          options.push({ id: randomUUID(), family: name, source: 'mine' })
        else unknown.push(name)
      }
      if (!families?.length && category)
        for (const e of CATALOGUE.filter((c) => c.category === category).slice(0, count))
          options.push({
            id: randomUUID(),
            family: e.family,
            source: 'catalogue',
            category: e.category,
            licence: e.licence,
          })
      if (options.length === 0)
        return {
          status: 'error',
          error: unknown.length
            ? `None of ${unknown.join(', ')} is a catalogue, installed or added font.`
            : 'Give families or a category.',
          fix: 'Name catalogue families (Inter, Lora, Poppins...) or pass a category.',
        }
      await createOptionRegistry(ctx.sessionDir).addFonts(options)
      await ctx.emit({ type: 'font-options', id: randomUUID(), fonts: options.slice(0, MAX_FONTS) })
      const skipped = unknown.length ? ` Skipped (not usable): ${unknown.join(', ')}.` : ''
      return {
        status: 'ok',
        summary: `${options.length} fonts are shown in the chat with Use buttons.${skipped} Say in one line why each fits and stop: the user picks. Use brand_use_font only for a font the user named.`,
        handles: [],
      }
    },
  })

/** brand_use_font: the candidate and the role; the usable gate decides, code writes the kit. */
export const brandUseFontTool = (ports: BrandPorts): ToolDefinition =>
  defineTool({
    manifest: brandUseFont,
    input: UseFontInput,
    run: async ({ candidateId, role }, ctx) => {
      const done = await chooseFont(choiceDepsOf(ctx, ports), ctx.session.id, role, { candidateId })
      if (!done.ok)
        return {
          status: 'error',
          error: done.message,
          fix: 'Pick another font or ask the user to add the file.',
        }
      if (done.saved) await announceSaved(savedPortsOf(ctx), done.saved)
      return { status: 'ok', summary: done.message, handles: [] }
    },
  })
