import type { ToolManifest } from '@shared/tools/manifest'

const base = {
  pack: 'brand-kit',
  version: '1.0.0',
  core: false,
  risk: 'local',
  requires: [],
  async: false,
} satisfies Partial<ToolManifest>

export const brandSuggestPalette: ToolManifest = {
  ...base,
  name: 'brand_suggest_palette',
  label: 'Suggesting brand colours',
  summary:
    'Suggest 1-3 checked brand colour palettes from an industry, a mood, a colour the user likes or colours to keep.',
  description:
    'Colours are made and checked by code, never by you: every palette passes text and accent contrast, a colour the user gave is kept exactly, and colour-blindness warnings show on the card. Modes: industry (industry + attributes), harmony (seed + harmony), seed (one to three colours the user gave), mood (playful, calm, bold, premium, warm, cool, energetic), keep (colours to keep exactly, the rest is made). Optional: variant light, dark or both; avoid (colours to stay away from); audience; usage; count 1-3. Shows a palette card in the chat; the user applies one with a button. Stop after the card. Never write a hex code yourself.',
  keywords: [
    'palette',
    'brand colours',
    'colors',
    'color scheme',
    'suggest colours',
    'mood',
    'industry',
    'contrast',
    'dark mode',
  ],
  examples: [
    'suggest brand colours for a bakery',
    'give me a calm color palette',
    'I like this blue, build a palette around it',
    'make a dark and a light version of the colours',
    'no more green, show other palettes',
  ],
}

export const brandTintScale: ToolManifest = {
  ...base,
  name: 'brand_tint_scale',
  label: 'Building a shade scale',
  summary: 'Build a 50 to 950 shade scale from one brand colour, shown as a palette option.',
  description:
    'One colour of the kit (or one the user gave) becomes a 50-950 scale built in code, shown as a palette option with contrast checked. Saves nothing by itself; the user applies it with the button. Never write a hex code yourself.',
  keywords: [
    'tint',
    'shade',
    'scale',
    'tints and shades',
    'lighter',
    'darker',
    'color scale',
    '50 950',
  ],
  examples: [
    'make shades of my primary colour',
    'give me a tint scale for this blue',
    'I need lighter and darker versions of the brand colour',
  ],
}

export const brandSuggestFonts: ToolManifest = {
  ...base,
  name: 'brand_suggest_fonts',
  label: 'Suggesting brand fonts',
  summary:
    'Show font choices for a brand: licence-safe catalogue families by style, or installed fonts.',
  description:
    'Shows a font card with up to 8 families the user may use (open licences only: OFL, Apache-2.0, Ubuntu). Give catalogue family names, or a category (sans-serif, serif, display, handwriting, monospace) to list some. Installed system fonts and fonts from the library can be named too. The user picks with Use buttons (heading, body or both); nothing is downloaded until they pick. Stop after the card.',
  keywords: [
    'fonts',
    'typography',
    'typeface',
    'heading font',
    'body font',
    'font pairing',
    'serif',
  ],
  examples: [
    'suggest fonts for my brand',
    'which font pairs well for a law firm',
    'show me some serif fonts for headings',
    'pick a friendly font',
  ],
}

export const brandUseFont: ToolManifest = {
  ...base,
  name: 'brand_use_font',
  label: 'Using the font',
  summary: 'Use a font candidate as the heading font, body font or both of the kit being made.',
  description:
    'Takes a candidate id from a font card and a role (heading, body or both). The font must pass the usable gate (installed, or an open-licence catalogue font that is downloaded into the library now, or a font file the user added); a font that fails is refused with a plain reason and the kit is unchanged. When the kit then has a name, five colours and two fonts it saves itself.',
  keywords: ['font', 'use font', 'heading font', 'body font', 'install font', 'typeface'],
  examples: [
    'use Lora for headings',
    'make Inter the body font',
    'use the font I just added for everything',
  ],
}

export const brandDraft: ToolManifest = {
  ...base,
  name: 'brand_draft',
  label: 'Keeping the brand draft',
  summary: 'Name the brand kit being made in this chat so it is kept as a draft that saves itself.',
  description:
    'Gives the kit being made a name (and optionally a tone). From then on it shows as a draft on the Brand kits page. It saves itself as a kit once it has a name, five colours (primary, secondary, accent, background, text) and two fonts, which the user picks with palette and font cards. Use brand_create instead when you already have every value from the user.',
  keywords: ['brand', 'draft', 'name', 'brand name', 'kit name', 'work in progress'],
  examples: [
    'call the brand Sunrise Bakery',
    'start a brand kit for my channel',
    'name this kit Acme',
  ],
}

export const paletteToolManifests = [
  brandSuggestPalette,
  brandTintScale,
  brandSuggestFonts,
  brandUseFont,
  brandDraft,
]
