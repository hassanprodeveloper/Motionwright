import type { PackManifest, Requirement, ToolManifest } from '@shared/tools/manifest'

const base = {
  pack: 'image-design',
  version: '1.0.0',
  core: false,
  risk: 'local',
  requires: [],
  async: false,
} satisfies Partial<ToolManifest>
const BROWSER: Requirement[] = [{ kind: 'module', id: 'browser' }]
/** Chrome writes PNG; ffmpeg converts to JPG (lead decision). */
const BROWSER_FFMPEG: Requirement[] = [...BROWSER, { kind: 'module', id: 'ffmpeg' }]

export const imagePackManifest: PackManifest = {
  id: 'image-design',
  title: 'Image design',
  summary:
    'Thumbnails, posters, ads, social posts, carousels and PDF posts designed as HTML/SVG and exported to PNG, JPG or PDF.',
  tier: 'free',
  version: '1.0.0',
  /** Modules are declared per tool, so writing tools stay available without them (048 AC-13). */
  requires: [],
}

export const imageWrite: ToolManifest = {
  ...base,
  name: 'image_write',
  label: 'Designing the image',
  summary:
    'Design a YouTube thumbnail, poster, ad, Instagram post/story, LinkedIn post, carousel or PDF post as HTML/CSS/SVG.',
  description:
    'Writes whole files into the session\'s image work folder `name` for a target (canvas size, safe area and page rules come from the target; pass size { width, height } only for a custom canvas). single targets: index.html; carousel: slides/01.html, slides/02.html…; linkedin-document: index.html with one <section class="page"> per page. Static only: no scripts, nothing remote. Pass the user\'s images or logos as elements ({ ref: { id, kind }, as: "photo.png" }); each is copied to assets/<as> and the result gives its path and pixel size for <img src> or CSS url(). Next: image_export.',
  keywords: [
    'thumbnail',
    'youtube thumbnail',
    'poster',
    'ad',
    'banner',
    'instagram',
    'story',
    'linkedin',
    'carousel',
    'slider',
    'pdf',
    'social post',
    'flyer',
    'design',
    'image',
  ],
  examples: [
    'make me a YouTube thumbnail from this photo',
    'design a poster for my concert on Friday',
    'an Instagram carousel with 5 tips',
    'create a LinkedIn post graphic announcing our launch',
    'a square ad for the summer sale',
  ],
}

export const imageExport: ToolManifest = {
  ...base,
  name: 'image_export',
  label: 'Queueing the export',
  summary:
    'Export an image design to PNG, JPG or PDF in the background; creates the output or adds a new version.',
  description:
    'Queues an export of work folder `name` on the still lane and returns { jobId, position } at once; end your turn, the session resumes with the output handle. Format must be one the target allows (pdf only for linkedin-document; png or jpg otherwise; default the first). Without outputId it makes a new output titled `title` (kind image, or pdf); with outputId it adds a version. Carousel exports one PNG per slide in one version.',
  keywords: ['export', 'render', 'png', 'jpg', 'pdf', 'download', 'image', 'save'],
  examples: [
    'export the thumbnail as PNG',
    'save the carousel',
    'make the PDF',
    'give me a JPG of the poster',
  ],
  requires: BROWSER_FFMPEG,
  async: true,
}

export const imageVerify: ToolManifest = {
  ...base,
  name: 'image_verify',
  label: 'Checking the design',
  summary:
    'Verify an image design: text overflow, safe area, contrast, text size, brand palette/fonts; returns a contact sheet.',
  description:
    'Measures the design in the browser and runs code checks: text that overflows its box or the canvas, text or logos outside the target safe area or in platform keep-out zones (YouTube length badge), contrast below WCAG, tiny text, colours or fonts outside the applied brand kit. Returns findings with fixes and a contact sheet of the exported pages to look at. At most 3 passes per output until the user replies.',
  keywords: [
    'verify',
    'check',
    'review',
    'quality',
    'contrast',
    'safe area',
    'overflow',
    'brand',
    'image',
  ],
  examples: [
    'check the thumbnail before showing me',
    'is the text readable on mobile',
    'verify the poster',
  ],
  requires: BROWSER,
}

export const imageToolManifests = [imageWrite, imageExport, imageVerify]
