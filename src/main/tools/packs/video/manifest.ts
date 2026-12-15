import { videoBroll, videoTranscribe } from './broll-manifest'
import { videoJoin } from './join-manifest'
import type { PackManifest, Requirement, ToolManifest } from '@shared/tools/manifest'

const base = {
  pack: 'video',
  version: '1.0.0',
  core: false,
  risk: 'local',
  requires: [],
  async: false,
} satisfies Partial<ToolManifest>
const RENDER: Requirement[] = [
  { kind: 'module', id: 'hyperframes' },
  { kind: 'module', id: 'browser' },
  { kind: 'module', id: 'ffmpeg' },
  { kind: 'module', id: 'ffprobe' },
]

export const videoPackManifest: PackManifest = {
  id: 'video',
  title: 'Motion-graphics video',
  summary:
    'Motion-graphics videos from HTML and GSAP via HyperFrames: write a composition, render a draft, verify, render the final MP4.',
  tier: 'free',
  version: '1.0.0',
  /** Modules are declared per tool, so writing tools stay available without them (048 AC-13). */
  requires: [],
}

export const videoWrite: ToolManifest = {
  ...base,
  name: 'video_write',
  label: 'Writing the video',
  summary:
    'Write or edit a motion-graphics video composition (HTML, CSS, GSAP timeline) for a target like YouTube, Shorts or Reels.',
  description:
    'Writes whole files into the session\'s video work folder `name` (reuse the same name to edit; every file you send replaces the old one). The entry file is index.html: a root with data-composition-id="main", data-start, data-duration (seconds), data-width and data-height equal to the target canvas; timed elements have class="clip" with data-start, data-duration and data-track-index; one paused GSAP timeline registered as window.__timelines["main"]. Paths are relative (no .., no absolute paths); allowed types: html css js mjs json svg txt md. The target is recorded with the composition. Pass library images, logos or fonts as elements ({ ref, as }) to get assets/<as>; pass a voiceover as audio (an audio output handle) to get audio/<file> and audio/captions.json for word-timed captions. Pass libs (three, lottie, d3, animejs) to place pinned scripts libs/<name>.js that index.html loads with <script src="libs/<name>.js"> (globals THREE, lottie, d3, anime). Pass segment n to write one segment of a long video into segments/n (each within the target length); join them with video_join. Next: video_render_draft.',
  keywords: [
    'video',
    'motion graphics',
    'composition',
    'animation',
    'gsap',
    'hyperframes',
    'scene',
    'explainer',
    'intro',
    'edit video',
  ],
  examples: [
    'make a 30 second launch video for my app',
    'animate my logo into a 5 second intro',
    'change the headline in scene 2',
    'build a YouTube Short explaining our pricing',
  ],
}

export const videoRenderDraft: ToolManifest = {
  ...base,
  name: 'video_render_draft',
  label: 'Queueing a draft render',
  summary:
    'Render a quick draft MP4 (15 fps) of a video composition in the background for review; adds a version to the output.',
  description:
    'Queues a draft render of work folder `name` on the render lane and returns { jobId, position } at once; end your turn, the session resumes when it finishes with the output handle. Without outputId it makes a new video output titled `title`; with outputId it adds a version. Fails at once if the folder has no index.html. With alpha: true it renders a transparent WebM (VP9 alpha; or ProRes 4444 .mov with alphaFormat prores) for lower thirds and overlays; the composition must have no background on html, body or the root. After it finishes run video_verify, then ask the user to review.',
  keywords: ['render', 'draft', 'preview', 'video', 'mp4', 'review', 'hyperframes'],
  examples: [
    'render a draft so I can see it',
    'show me a preview of the video',
    'make a quick version first',
  ],
  requires: RENDER,
  async: true,
}

export const videoRenderFinal: ToolManifest = {
  ...base,
  name: 'video_render_final',
  label: 'Queueing the final render',
  summary:
    'Render the final full-quality MP4 of an approved video composition in the background; adds the final version.',
  description:
    'Queues a full-quality render (target frame rate) of work folder `name` and adds it as a new version of output `outputId`. Only after the user approved a draft of the same composition. Pass alpha: true for a transparent WebM (VP9 with a real alpha channel; alphaFormat prores gives a ProRes 4444 .mov for editors) for lower thirds and overlays; use the same alpha as the draft. Returns { jobId, position } at once; end your turn.',
  keywords: [
    'render',
    'final',
    'export',
    'video',
    'mp4',
    'full quality',
    'download',
    'alpha',
    'transparent',
    'overlay',
    'webm',
    'prores',
  ],
  examples: [
    'looks good, render the final',
    'export the video in full quality',
    'make the final mp4',
    'export the lower third as a transparent webm',
  ],
  requires: RENDER,
  async: true,
}

export const videoVerify: ToolManifest = {
  ...base,
  name: 'video_verify',
  label: 'Checking the video',
  summary:
    'Verify a rendered video: check timing, canvas size and brand colours/fonts, then return a keyframe contact sheet.',
  description:
    'Runs code checks on the composition the version was rendered from (HyperFrames lint, duration within the target limit, clips inside the timeline, canvas equals the target, brand palette and fonts when a kit is applied) and grabs keyframes of the rendered version into one contact sheet you look at. At most 3 passes per output until the user replies; then show the user.',
  keywords: [
    'verify',
    'check',
    'review',
    'quality',
    'keyframes',
    'contact sheet',
    'timing',
    'brand',
    'video',
  ],
  examples: [
    'check the video before showing me',
    'is the text readable in every scene',
    'verify the draft',
  ],
  requires: [
    { kind: 'module', id: 'ffmpeg' },
    { kind: 'module', id: 'browser' },
    { kind: 'module', id: 'hyperframes' },
  ],
}

export { videoBroll, videoJoin, videoTranscribe }
export const videoToolManifests = [
  videoWrite,
  videoRenderDraft,
  videoRenderFinal,
  videoVerify,
  videoJoin,
  videoTranscribe,
  videoBroll,
]
