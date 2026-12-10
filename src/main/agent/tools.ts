import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { z } from 'zod'
import { agentTools } from '@shared/agent-tools'
import type { ToolName } from '@shared/agent-tools'
import type { MessageBlock } from '@shared/blocks'
import type { GenerationStore } from '../generations/store'
import { listStyles } from '../knowledge'
import { createBasicsTools } from './tools-basics'
import { createAttachmentTools } from './tools-attachments'
import type { AttachmentService } from '../attachments/service'
import { askQuestions } from './tools-questions'
import type { BrandWiring } from '../brand/port'
import { appendDesignNote } from '../brief/notes'
import { describeChoices, emptyChoices, isValidMusic, isValidVoice } from '../library/choices'
import type { AudioChoices } from '../library/choices'
import type { ToolHost, ToolResult } from './port'

type Deps = {
  generationId: string
  store: GenerationStore
  emit: (block: MessageBlock) => Promise<void>
  /** Handles write_files, render and the audio tools. Without it the build tools say they are unavailable. */
  build?: Pick<ToolHost, 'call'>
  /** The voices and music that exist right now; update_settings rejects anything else. */
  audioChoices?: () => Promise<AudioChoices>
  /** The user's brand kits; update_settings accepts only their ids (spec 010). */
  brand?: BrandWiring
  /** Handles search_web and fetch_page (spec 011). Without it they say research is unavailable. */
  research?: Pick<ToolHost, 'call'>
  /** Handles check_platform_metadata for this generation's destination (spec 017). */
  platform?: Pick<ToolHost, 'call'>
  /** Marks a block changed (forms the agent replaces, spec 024). */
  patch?: (blockId: string, p: Record<string, unknown>) => Promise<void>
  /** Attached images of this generation: list_attachments and use_attachment (spec 026). */
  attachments?: Pick<AttachmentService, 'list' | 'get' | 'pathOf'>
  /** read_site_brand for this generation (spec 024). */
  siteBrand?: (url: string) => Promise<ToolResult>
}

const LOCKED = ['kind', 'destination']
const ok = (message: string): ToolResult => ({ ok: true, message })
const fail = (error: string): ToolResult => ({ ok: false, error })
const isToolName = (n: string): n is ToolName => Object.hasOwn(agentTools, n)

/** Executes the agent's tools. Locked fields are enforced here, in the tool layer (ADR 0010, 0011). */
export function createToolHost({
  generationId: id,
  store,
  emit,
  build,
  audioChoices,
  brand,
  research,
  platform,
  patch,
  siteBrand,
  attachments,
}: Deps): ToolHost {
  const newId = (): string => randomUUID()
  const basics = createBasicsTools({ id, store, emit, patch, brand, siteBrand })
  const images =
    attachments &&
    createAttachmentTools({
      compositionDir: join(store.folder(id), 'composition'),
      attachments: {
        list: () => attachments.list(id),
        get: (a) => attachments.get(id, a),
        pathOf: (r) => attachments.pathOf(id, r),
      },
    })
  return {
    call: async (name, raw): Promise<ToolResult> => {
      if (!isToolName(name)) return fail(`Unknown tool: ${name}`)
      if (name === 'update_settings') {
        const patch = (raw as { patch?: Record<string, unknown> } | null)?.patch
        const locked = Object.keys(patch ?? {}).filter((k) => LOCKED.includes(k))
        if (locked.length)
          return fail(`${locked.join(' and ')} is locked for this generation and cannot be changed`)
      }
      const parsed = agentTools[name].safeParse(raw)
      if (!parsed.success) return fail(z.prettifyError(parsed.error))
      if (name === 'update_settings') {
        const style = agentTools.update_settings.parse(raw).patch.style
        const known = listStyles().map((s) => s.id)
        if (style && !known.includes(style))
          return fail(`Unknown style "${style}". Known styles: ${known.join(', ')}.`)
        const { voice, music } = agentTools.update_settings.parse(raw).patch
        if (voice !== undefined || music !== undefined) {
          const c = (await audioChoices?.()) ?? emptyChoices
          if (voice !== undefined && !isValidVoice(c, voice))
            return fail(`Unknown voice "${voice}". ${describeChoices(c)}`)
          if (music !== undefined && !isValidMusic(c, music))
            return fail(`Unknown music "${music}". ${describeChoices(c)}`)
        }
        const kitId = agentTools.update_settings.parse(raw).patch.brandKitId
        if (kitId) {
          const kits = (await brand?.kits()) ?? []
          if (!kits.some((k) => k.id === kitId))
            return fail(
              `Unknown brand kit "${kitId}". Known kits: ${kits.map((k) => `${k.name} (${k.id})`).join(', ') || 'none'}.`,
            )
        }
      }

      switch (name) {
        case 'show_form': {
          const i = agentTools.show_form.parse(raw)
          await emit({
            type: 'form',
            id: newId(),
            title: i.title,
            fields: i.fields,
            submitLabel: i.submitLabel,
            isSubmitted: false,
            ...(i.note ? { note: i.note } : {}),
          })
          return ok(
            'Form shown. It is optional: the user may submit it or answer in the message box.',
          )
        }
        case 'show_choices': {
          const { prompt, options, allowMultiple } = agentTools.show_choices.parse(raw)
          await emit({ type: 'choices', id: newId(), prompt, options, allowMultiple })
          return ok('Choices shown. Wait for the user to answer.')
        }
        case 'ask_questions':
          return askQuestions({ id, store, emit }, agentTools.ask_questions.parse(raw))
        case 'show_plan': {
          const { title, summary, steps } = agentTools.show_plan.parse(raw)
          await emit({ type: 'plan', id: newId(), title, summary, steps })
          return ok('Plan shown. Wait for the user to approve or ask for changes.')
        }
        case 'open_panel': {
          const i = agentTools.open_panel.parse(raw)
          await emit({ type: 'navigation', id: newId(), label: `Open ${i.panel}`, target: i.panel })
          return ok('Button shown.')
        }
        case 'update_settings': {
          const i = agentTools.update_settings.parse(raw)
          await store.writeSettings(id, { ...(await store.readSettings(id)), ...i.patch })
          if (i.patch.brandKitId !== undefined) await brand?.attach(id, i.patch.brandKitId)
          return ok('Settings updated.')
        }
        case 'ask_brand_basics':
          return basics.ask(raw)
        case 'apply_brand':
          return basics.apply(raw)
        case 'read_site_brand':
          return basics.read(raw)
        case 'record_decision':
          await store.appendDecision(id, agentTools.record_decision.parse(raw).text)
          return ok('Decision recorded.')
        case 'record_feedback':
          await store.appendFeedback(id, agentTools.record_feedback.parse(raw).text)
          return ok('Feedback recorded.')
        case 'list_attachments':
          return images ? images.list() : fail('Attached images are not available.')
        case 'use_attachment':
          return images
            ? images.use(agentTools.use_attachment.parse(raw))
            : fail('Attached images are not available.')
        case 'note_design':
          await appendDesignNote(store.folder(id), agentTools.note_design.parse(raw).text)
          return ok('Design note saved.')
        case 'write_files':
        case 'render':
        case 'make_voiceover':
        case 'make_music':
          return build ? build.call(name, raw) : fail('Building is not available yet.')
        case 'search_web':
        case 'fetch_page':
          return research ? research.call(name, raw) : fail('Web research is not available.')
        case 'check_platform_metadata':
          return platform ? platform.call(name, raw) : fail('Platform checks are not available.')
        case 'analyze_logo':
        case 'propose_kit':
        case 'audit_logo':
        case 'propose_logo':
        case 'use_font':
        case 'suggest_palette':
        case 'tint_scale':
          return fail('That tool exists only while making a brand kit.')
      }
    },
  }
}
