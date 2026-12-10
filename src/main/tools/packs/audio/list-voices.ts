import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'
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
    run: async () => {
      void deps
      return notImplemented('audio_list_voices')
    },
  })
