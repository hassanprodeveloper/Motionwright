import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-delivery-specs',
  title: 'Delivery specs and QC checklist',
  group: 'craft',
  useWhen:
    'Planning platforms and formats for a video, or checking a draft against a delivery checklist before final render.',
  tags: ['delivery', 'specs', 'platforms', 'qc', 'checklist', 'export', 'captions', 'safe-area'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/freelance-motion-skills',
    skill: 'video-delivery-specs',
    commit: 'fbee875',
  },
  body: `Adapted from iart-ai/freelance-motion-skills (MIT) video-delivery-specs; rewritten for Motionwright.

Do not invent platform numbers. Resolution, frame rate, length limit, safe area and keep-out regions come from the destination registry: call studio_destination_presets for each target and use what it returns. studio_check_platform_metadata checks title, description and tags length rules for a platform. If a preset says its values are not verified, say so to the user.

Choose the path first
- One platform: build natively for its target.
- Several platforms: build the 16:9 master with the key content in a center square, then make a separate composition per vertical target (restack the layout, do not crop). One video_write folder per target, same script.
- Platforms that cover the screen with buttons (all vertical social): the safe area governs the layout before anything else.

Typical targets in the app (confirm with the preset)
- youtube-video and video-ad: 1920x1080, 30 fps.
- youtube-short, instagram-reel, instagram-story-video, tiktok-video: 1080x1920, 30 fps, each with its own length cap.
- square-video: 1080x1080.
Keep the length at or under the target cap. Long videos are made in segments and joined (video_join).

Captions
- Social: burn captions in, inside the safe area, 2 lines at most, 3-6 words per line, large (above 5% of the canvas height), high contrast on a scrim. See audio_captions for timed captions.
- Long-form YouTube: a sidecar caption file is better than burned text; mention it to the user.

Audio
- With a voiceover, set the composition duration to the soundtrack length. Music sits under speech, clearly quieter. No clipping, no silence at the start.

QC checklist (run on the draft, then after fixes)
1. Duration equals the plan and the target cap; no black frames at the start or end.
2. Hook in the first 1-2 s; last frame held at least 2 s.
3. Text inside the safe area at every moment, not just the first frame; nothing hidden by platform keep-out regions.
4. Every text readable for its duration (about 3 words per second plus 1 s).
5. Contrast 4.5:1 for text; brand kit palette and fonts only when a kit is applied.
6. No flashing: no more than 3 flashes per second.
7. Spelling and numbers match the brief. Names and prices checked against the source.
8. Audio audible and in sync; voiceover not covered by music.
9. Fonts and images all load from the work folder; no placeholder art; no lorem ipsum.
10. video_verify passes without errors; the draft was viewed, not just verified.

Handover to the user
Tell them the file, the target it fits, the length, and anything the platform will change (re-compression, cropping). After they approve, video_render_final once, with the same outputId.`,
}
