import { z } from 'zod'
import { defineTool } from '../../../types'
import type { ToolDefinition } from '../../../types'
import { patchDraft } from '../draft-ops'
import { missingText } from '../draft-ops'
import { choiceDepsOf } from '../ports'
import type { BrandPorts } from '../ports'
import { announceSaved, savedPortsOf } from '../saved'
import { brandDraft } from '../manifest-palette'

export const BrandDraftInput = z.strictObject({
  name: z.string().trim().min(1).max(60),
  tone: z.string().trim().max(200).optional().describe('How the brand sounds, a few words.'),
})

/** brand_draft: the name makes the kit a draft (spec 057 AC-9); it saves itself when complete (AC-10). */
export const brandDraftTool = (ports: BrandPorts): ToolDefinition =>
  defineTool({
    manifest: brandDraft,
    input: BrandDraftInput,
    run: async ({ name, tone }, ctx) => {
      const { drafts, kits } = choiceDepsOf(ctx, ports)
      const done = await patchDraft({ drafts, kits }, ctx.session.id, {
        name,
        ...(tone !== undefined ? { tone } : {}),
      })
      if (done.saved) {
        await announceSaved(savedPortsOf(ctx), done.saved)
        return {
          status: 'ok',
          summary: `The kit "${name}" is complete and was saved.`,
          handles: [],
        }
      }
      return {
        status: 'ok',
        summary: `The draft "${name}" is kept on the Brand kits page. It still needs ${missingText(done.draft).join(', ')}; the user chooses colours and fonts on the cards. It saves itself when complete.`,
        handles: [],
      }
    },
  })
