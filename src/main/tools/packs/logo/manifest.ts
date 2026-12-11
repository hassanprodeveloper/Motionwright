import type { PackManifest, Requirement, ToolManifest } from '@shared/tools/manifest'

const base = {
  pack: 'logo',
  version: '1.0.0',
  core: false,
  risk: 'local',
  requires: [],
  async: false,
} satisfies Partial<ToolManifest>
const BROWSER: Requirement[] = [{ kind: 'module', id: 'browser' }]

export const logoPackManifest: PackManifest = {
  id: 'logo',
  title: 'Logo',
  summary:
    'SVG logo concepts (wordmark, lettermark, symbol, combination), refinement, and PNG/SVG export in several sizes.',
  tier: 'free',
  version: '1.0.0',
  requires: [],
}

export const logoCreate: ToolManifest = {
  ...base,
  name: 'logo_create',
  label: 'Drawing logo concepts',
  summary:
    'Create 2-6 distinct SVG logo concepts (wordmark, lettermark, symbol, combination mark) for a brand or channel.',
  description:
    'Saves each concept as concepts/NN.svg in the logo work folder `name` and makes one logo output holding all of them, so the user can compare and pick. Each concept: a title, the full <svg> source (square viewBox, flat shapes, at most 4 colours, no scripts, images or external links) and a one-line rationale. Every SVG is checked; findings are returned per concept. Next: let the user pick, then logo_refine.',
  keywords: [
    'logo',
    'concepts',
    'wordmark',
    'lettermark',
    'monogram',
    'icon',
    'symbol',
    'emblem',
    'mark',
    'svg',
    'identity',
    'create',
  ],
  examples: [
    'design a logo for my channel',
    'make me a few logo concepts for a coffee shop',
    'a minimal wordmark for my startup',
    'an app icon logo',
  ],
}

export const logoRefine: ToolManifest = {
  ...base,
  name: 'logo_refine',
  label: 'Refining the logo',
  summary:
    'Refine a chosen logo concept: change shapes, colours, weight or spacing; saves a new logo version.',
  description:
    'Saves the given SVG as logo.svg of the logo output (a new output titled `title` the first time, then new versions with outputId). basedOn names the concept number it came from. Runs the SVG checks and, with a brand kit applied, the palette check, and returns findings. Next: logo_verify, then logo_export once the user is happy.',
  keywords: ['logo', 'refine', 'edit', 'tweak', 'change', 'color', 'bolder', 'simplify', 'svg'],
  examples: [
    'make the logo bolder and blue',
    'tweak the second concept with simpler shapes',
    'tighten the letter spacing in the wordmark',
  ],
}

export const logoExport: ToolManifest = {
  ...base,
  name: 'logo_export',
  label: 'Queueing the logo export',
  summary:
    'Export a logo as SVG and PNG in several sizes (transparent or solid background) in the background.',
  description:
    'Queues an export of the current (or given) version of logo output `outputId` on the still lane and returns { jobId, position } at once; end your turn. Rasterises logo.svg to logo-<size>.png for each size (16-4096 px, square), on a transparent background or a hex colour, and adds a version with logo.svg plus the PNGs.',
  keywords: ['logo', 'export', 'png', 'svg', 'download', 'sizes', 'transparent', 'favicon', 'icon'],
  examples: [
    'export the logo as svg',
    'give me the logo as a transparent png',
    'download my logo in different sizes',
    'make a favicon of the logo',
  ],
  requires: BROWSER,
  async: true,
}

export const logoVerify: ToolManifest = {
  ...base,
  name: 'logo_verify',
  label: 'Checking the logo',
  summary:
    'Verify a logo: SVG safety and structure, colour count, brand palette, and a contact sheet at 16-256 px.',
  description:
    'Runs the SVG checks (no scripts or external files, viewBox, square, at most 4 colours, no live text, no hairline strokes) and the brand palette check on every SVG of the version, then returns a contact sheet showing the logo at 16, 32, 64 and 256 px on light and dark to judge small-size legibility. At most 3 passes per output until the user replies.',
  keywords: [
    'logo',
    'verify',
    'check',
    'legibility',
    'small size',
    'favicon',
    'contact sheet',
    'brand',
  ],
  examples: [
    'does the logo work at small sizes',
    'check the logo before exporting',
    'verify the logo concepts',
  ],
  requires: BROWSER,
}

export const logoToolManifests = [logoCreate, logoRefine, logoExport, logoVerify]
