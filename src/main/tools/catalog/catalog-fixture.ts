import type { Tombstone } from '@shared/tools/manifest'
import { createRegistry } from '../registry'
import type { Registry } from '../registry'
import { createCatalog } from './index'
import type { ToolCatalog } from './index'
import { fakeChecker, fakePack, fakeRunner, fakeTool } from './fakes'

/** A small realistic catalog for catalog, discovery and MCP tests (spec 048). */
export const TOMBSTONE: Tombstone = {
  name: 'video_render',
  removedIn: '2.0.0',
  replacedBy: 'video_render_draft',
  note: 'Split into draft and final.',
}

export function fixturePacks() {
  const video = fakePack(
    'video',
    [
      fakeTool('video_create', 'video', {
        summary: 'Motion graphics video: start an animated launch video, explainer or intro.',
        keywords: ['video', 'animation', 'motion', 'explainer'],
        examples: ['make me a launch video', 'animated explainer for my app'],
      }),
      fakeTool('video_render_draft', 'video', {
        summary: 'Render a quick draft preview of the video to watch.',
        keywords: ['render', 'preview', 'draft'],
        examples: ['show me a preview', 'render a draft'],
        async: true,
      }),
      fakeTool('video_render_old', 'video', {
        summary: 'Render the video draft preview (old name).',
        keywords: ['render', 'preview', 'draft'],
        examples: ['render a draft', 'preview video'],
        deprecated: { replacedBy: 'video_render_draft', note: 'Renamed.' },
      }),
    ],
    { skill: 'VIDEO SKILL', runners: [fakeRunner('video.render')] },
  )
  const image = fakePack(
    'image-design',
    [
      fakeTool('image_write', 'image-design', {
        summary: 'Design a poster, YouTube thumbnail, ad or social post as an image.',
        keywords: ['poster', 'thumbnail', 'ad', 'social', 'image'],
        examples: ['make a youtube thumbnail', 'design a poster for my concert'],
      }),
    ],
    { skill: 'IMAGE SKILL' },
  )
  const audio = fakePack(
    'audio',
    [
      fakeTool('audio_make_voiceover', 'audio', {
        summary: 'Voiceover narration from a script with a local voice.',
        keywords: ['voiceover', 'narration', 'voice', 'speech'],
        examples: ['add a voiceover', 'narrate this script'],
        requires: [{ kind: 'module', id: 'speech' }],
      }),
    ],
    { skill: 'AUDIO SKILL' },
  )
  const studio = fakePack('studio', [
    fakeTool('studio_ask_questions', 'studio', {
      core: true,
      summary: 'Ask the user questions in one card with recommended options.',
      keywords: ['questions', 'ask'],
    }),
  ])
  return [studio, video, image, audio]
}

/** Registry + catalog over the fixture packs; `missing` requirement ids are unmet (default: `speech`). */
export function fixtureCatalog(missing = ['speech']): { registry: Registry; catalog: ToolCatalog } {
  const registry = createRegistry(fixturePacks(), { tombstones: [TOMBSTONE] })
  return { registry, catalog: createCatalog({ registry, requirements: fakeChecker(missing) }) }
}
