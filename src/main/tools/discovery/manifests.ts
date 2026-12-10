import { PackManifest, ToolManifest } from '@shared/tools/manifest'
import { DISCOVERY_PACK_ID } from '@shared/tools/platform'

/** Agent-facing text of the discovery pack. Prompt material: versioned and reviewed like code. */
export const DISCOVERY_PACK = PackManifest.parse({
  id: DISCOVERY_PACK_ID,
  title: 'Tool discovery',
  summary: 'Find, load and run tools that are not listed yet.',
  tier: 'free',
  version: '1.0.0',
})

export const DISCOVERY_SKILL =
  'Only the core tools are listed at first. Search with tools_find, load what you need with tools_load, ' +
  'and call a just-loaded tool with tools_run until it is listed on your next turn.'

const base = { pack: DISCOVERY_PACK_ID, version: '1.0.0', core: true, risk: 'local' } as const

export const FIND_MANIFEST = ToolManifest.parse({
  ...base,
  name: 'tools_find',
  label: 'Finding tools',
  summary:
    'Search tools by what you want to do; returns short cards (name, summary, ready or what is missing).',
  description:
    'Search the tool catalog when no listed tool fits the task. Describe the task in plain words ' +
    '(for example "youtube thumbnail from a photo"). Optional `pack` narrows to one pack, `limit` up to 8. ' +
    'Cards carry no input schema: load a tool with tools_load to get it. A card that is not ready says what ' +
    'is missing and how the user fixes it; tell the user instead of loading it.',
  keywords: ['search', 'find', 'tools', 'discover'],
  examples: ['find a tool for thumbnails', 'is there a tool for voiceover'],
})

export const LOAD_MANIFEST = ToolManifest.parse({
  ...base,
  name: 'tools_load',
  label: 'Loading tools',
  summary: 'Load tools by name for this session; returns their input schemas and the pack guide.',
  description:
    'Load up to 10 tools by exact name (from tools_find). Loaded tools are listed natively from your next ' +
    'turn; in this turn call them with tools_run. Every load returns the guide of each pack named: follow it. ' +
    'Removed tools answer with their replacement; tools that are not ready answer with the fix.',
  keywords: ['load', 'enable', 'tools', 'add'],
  examples: ['load the thumbnail tools', 'enable the voiceover tool'],
})

export const RUN_MANIFEST = ToolManifest.parse({
  ...base,
  name: 'tools_run',
  label: 'Running a tool',
  summary: 'Run a loaded tool that is not listed yet this turn, by name with its input object.',
  description:
    'Call a tool you loaded with tools_load in this turn, before it is listed natively. Pass `name` and ' +
    '`input` exactly as its schema says; invalid input returns the fields to fix. Prefer the native tool ' +
    'once it is listed.',
  keywords: ['run', 'call', 'execute', 'dispatch'],
  examples: ['run the tool I just loaded', 'call video_render_draft now'],
})
