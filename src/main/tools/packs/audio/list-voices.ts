import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { kitPresetId } from './kit-voice'
import type { AudioToolDeps } from './ports'

export const ListVoicesInput = z.object({
  kind: z.enum(['all', 'preset', 'recording']).default('all'),
})
export type ListVoicesInput = z.infer<typeof ListVoicesInput>

/** Heading of the recordings section; only uploaded voice elements go under it (not `source: 'pack'`). */
export const RECORDINGS_HEADING = 'Your recordings (use audio_use_recording):'

export const NO_VOICE_MODULE =
  'Preset voices need the voice module. Tell the user to install it on the Setup page, or use a narration recording or no voiceover.'

export const listVoicesManifest = ToolManifest.parse({
  name: 'audio_list_voices',
  pack: 'audio',
  version: '1.0.0',
  label: 'Listing voices',
  summary:
    'List voices for voiceover: preset voices with language, narration recordings, and the brand kit default.',
  description:
    'Lists the preset voices of the installed voice module (id, name, language; voice-pack samples are listed with them, never as recordings), the narration recordings the user uploaded in the library (voice elements, used with audio_use_recording), which preset the brand kit uses, and "No voiceover". Use it before asking the user to pick a voice; offer the brand kit voice first.',
  keywords: [
    'voices',
    'voice list',
    'narrator',
    'accent',
    'language',
    'male',
    'female',
    'recording',
    'pick voice',
  ],
  examples: [
    'which voices can I choose from?',
    'is there a British voice?',
    'show me the narrator options',
  ],
  risk: 'local',
})

export const createListVoices = (deps: AudioToolDeps) =>
  defineTool({
    manifest: listVoicesManifest,
    input: ListVoicesInput,
    run: async ({ kind }, ctx) => {
      const kitId = ctx.session.state.brandKitId
      const kit = kitId ? await deps.brandVoice(kitId) : undefined
      const kitPreset = kit ? kitPresetId(kit) : undefined
      const voices = await ctx.elements.search('', ['voice'])
      const samples = voices.filter((e) => e.source === 'pack')
      const recordings = voices.filter((e) => e.source !== 'pack')
      const out: string[] = []
      if (kind !== 'recording') {
        const presets = await deps.presetVoices()
        if (!presets) out.push(NO_VOICE_MODULE)
        else {
          out.push('Preset voices (use the id with audio_voiceover):')
          for (const v of presets)
            out.push(
              `- ${v.id}: ${v.name}, ${v.language}${v.id === kitPreset ? ' (brand kit voice, the default)' : ''}`,
            )
          for (const s of samples)
            out.push(`- ${s.id}: ${s.name} (voice-pack sample, same as ${s.id.slice(5)})`)
        }
      }
      if (kind !== 'preset') {
        out.push(RECORDINGS_HEADING)
        if (recordings.length === 0) out.push('- (none uploaded)')
        for (const r of recordings)
          out.push(`- ${r.id}: ${r.name}${r.seconds ? `, ${Math.round(r.seconds)} s` : ''}`)
        if (kit?.kind === 'element' && kitPreset === undefined)
          out.push(`The brand kit voice is the recording ${kit.ref.id}.`)
      }
      out.push('- No voiceover: skip narration and make the video silent or with music only.')
      return { status: 'ok', summary: out.join('\n'), handles: [] }
    },
  })
