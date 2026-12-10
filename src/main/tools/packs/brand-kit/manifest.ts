import type { PackManifest, ToolManifest } from '@shared/tools/manifest'

const base = {
  pack: 'brand-kit',
  version: '1.0.0',
  core: false,
  risk: 'local',
  requires: [],
  async: false,
} satisfies Partial<ToolManifest>

export const brandPackManifest: PackManifest = {
  id: 'brand-kit',
  title: 'Brand kit',
  summary:
    "Brand kits: palette, fonts, logo, tone, voice and do/don't rules that keep every video, image and logo on brand.",
  tier: 'free',
  version: '1.0.0',
  requires: [],
}

export const brandCreate: ToolManifest = {
  ...base,
  name: 'brand_create',
  label: 'Saving the brand kit',
  summary:
    'Create a brand kit (palette with roles, heading/body fonts, logo, tone, voice, rules) and apply it to the session.',
  description:
    "Saves a new brand kit and, unless apply is false, makes it this session's kit so every design and video tool and the verify checks use it. The palette needs the roles primary, background and text (hex #rrggbb); pick text/background with at least 4.5:1 contrast. Fonts: one heading and one body family; attach uploaded font files by element id, otherwise use system fonts. Logo: an element id from the library or a logo output pinned to it. Tone: a few words. Rules: short do and don't lines. Returns the kit id and a brand-kit output handle (version 1).",
  keywords: [
    'brand',
    'brand kit',
    'palette',
    'colors',
    'fonts',
    'typography',
    'identity',
    'style guide',
    'tone',
    'create',
  ],
  examples: [
    'build my brand kit',
    'make a brand kit with these colours and fonts',
    'set up a style guide for my channel',
    'create a brand identity for my bakery',
  ],
}

export const brandUpdate: ToolManifest = {
  ...base,
  name: 'brand_update',
  label: 'Updating the brand kit',
  summary:
    'Update a brand kit: change palette colours, fonts, logo, tone, voice or rules; makes a new kit version.',
  description:
    'Applies a partial change to an existing kit (only the fields given; logo or voiceId null removes them) and bumps its version. Snapshots the new version as a brand-kit output version in this session. Unknown id: call brand_list first. Sessions using the kit see the change on their next turn.',
  keywords: [
    'brand',
    'brand kit',
    'update',
    'change',
    'edit',
    'palette',
    'colors',
    'fonts',
    'logo',
    'tone',
  ],
  examples: [
    'change my brand accent colour to orange',
    'use Inter as the body font in my brand kit',
    'add "never use emoji" to my brand rules',
  ],
}

export const brandGet: ToolManifest = {
  ...base,
  name: 'brand_get',
  label: 'Reading the brand kit',
  summary:
    "Get a brand kit in full: palette roles and hex values, fonts, logo, tone, voice, do/don't rules.",
  description:
    'Returns the kit as compact text. Without an id, returns the kit applied to this session (or says there is none).',
  keywords: ['brand', 'brand kit', 'get', 'show', 'read', 'palette', 'fonts'],
  examples: ['what are my brand colours', 'show me the brand kit', 'which fonts does my brand use'],
}

export const brandList: ToolManifest = {
  ...base,
  name: 'brand_list',
  label: 'Listing brand kits',
  summary: 'List saved brand kits with id, name, version and colours; filter by name.',
  description:
    'Lists every saved kit, newest first (at most 50), one line each. Use it to find an id for brand_apply, brand_get or brand_update.',
  keywords: ['brand', 'brand kits', 'list', 'find', 'saved', 'all kits'],
  examples: ['which brand kits do I have', 'use my podcast brand kit', 'list my brands'],
}

export const brandApply: ToolManifest = {
  ...base,
  name: 'brand_apply',
  label: 'Applying the brand kit',
  summary:
    'Apply a brand kit to this session (or remove it) so designs, videos and verify checks follow it.',
  description:
    "Sets the session's brand kit; from the next turn the kit is in the session bearings and verify enforces its palette and fonts. id null removes the kit from the session (the kit itself stays).",
  keywords: ['brand', 'brand kit', 'apply', 'use', 'switch', 'session', 'remove'],
  examples: [
    'use my Acme brand kit for this',
    'switch to the podcast brand',
    'stop using the brand kit',
  ],
}

export const brandToolManifests = [brandCreate, brandUpdate, brandGet, brandList, brandApply]
