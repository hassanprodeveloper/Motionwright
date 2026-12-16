import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { kitVoiceOf } from './kit-voice'
import { ownVoiceRef } from '@shared/voices'
import type { AudioToolDeps } from './ports'

/** Voice lookups must see every voice, not just the 8 the @-picker shows. */
export const ALL_VOICES = 1000

export const ListVoicesInput = z.object({
  kind: z.enum(['all', 'voice', 'recording']).default('all'),
})
export type ListVoicesInput = z.infer<typeof ListVoicesInput>

/** Heading of the recordings section; only uploaded voice elements go under it (not `source: 'pack'`). */
export const RECORDINGS_HEADING = 'Your recordings (use audio_use_recording):'

export const NO_VOICE_MODULE =
  'Sample voices need the voice pack, and every voice needs the voice engine. Tell the user to install them on the Setup page, or use a narration recording or no voiceover.'

export const listVoicesManifest = ToolManifest.parse({
  name: 'audio_list_voices',
  pack: 'audio',
  version: '1.0.0',
  label: 'Listing voices',
  summary:
    "List voices for voiceover: sample voices, the user's own voices, narration recordings, and the brand kit default.",
  description:
    'Lists the sample voices of the installed voice pack (`pack-<id>`), the user\'s own voices (`own-<id>`), both spoken with audio_voiceover; the narration recordings the user uploaded in the library (voice elements, played as they are with audio_use_recording); which voice the brand kit uses; and "No voiceover". Use it before asking the user to pick a voice; offer the brand kit voice first. The old preset voices no longer exist.',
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
      const kitChoice = kit ? kitVoiceOf(kit) : undefined
      const kitRef = kitChoice?.kind === 'ref' ? kitChoice.ref : undefined
      const voices = await ctx.elements.search('', ['voice'], ALL_VOICES)
      const samples = voices.filter((e) => e.source === 'pack')
      const recordings = voices.filter((e) => e.source !== 'pack')
      const out: string[] = []
      if (kind !== 'recording') {
        const mine = await deps.ownVoices()
        const star = (id: string): string =>
          id === kitRef ? ' (brand kit voice, the default)' : ''
        out.push('Sample voices (use the id with audio_voiceover):')
        if (samples.length === 0) out.push(`- (none) ${NO_VOICE_MODULE}`)
        for (const s of samples) out.push(`- ${s.id}: ${s.name}${star(s.id)}`)
        out.push('Your own voices (use the id with audio_voiceover):')
        if (mine.length === 0) out.push('- (none added)')
        for (const v of mine)
          out.push(
            `- ${ownVoiceRef(v.id)}: ${v.name}, ${String(Math.round(v.seconds))} s${star(ownVoiceRef(v.id))}`,
          )
        const blocked = await deps.engineBlocker()
        if (blocked) out.push(blocked)
        out.push('Speaking can take several minutes on older computers; tell the user.')
        if (kitChoice?.kind === 'removed')
          out.push(
            `Voice no longer available: the brand kit voice "${kitChoice.id}" was a removed preset. Ask the user to pick a sample or own voice.`,
          )
      }
      if (kind !== 'voice') {
        out.push(RECORDINGS_HEADING)
        if (recordings.length === 0) out.push('- (none uploaded)')
        for (const r of recordings)
          out.push(`- ${r.id}: ${r.name}${r.seconds ? `, ${Math.round(r.seconds)} s` : ''}`)
        if (kitChoice?.kind === 'recording')
          out.push(`The brand kit voice is the recording ${kitChoice.id}.`)
      }
      out.push('- No voiceover: skip narration and make the video silent or with music only.')
      return { status: 'ok', summary: out.join('\n'), handles: [] }
    },
  })
