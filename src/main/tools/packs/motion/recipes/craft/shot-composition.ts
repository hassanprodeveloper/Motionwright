import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-shot-composition',
  title: 'Shot composition, grids and safe areas',
  group: 'craft',
  useWhen:
    'Laying out a frame or planning camera moves: grids, focal point, safe areas per target, parallax, aspect adaptation.',
  tags: [
    'composition',
    'grid',
    'safe-area',
    'framing',
    'camera',
    'parallax',
    'layout',
    'aspect-ratio',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'shot-composition',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills (MIT) shot-composition; rewritten for HyperFrames and GSAP.

Safe areas (from the video targets; keep ALL text, captions and logos inside)
- Landscape targets (youtube-video, video-ad, square-video): even insets. Use at least 6% of the width on each side and 6% top and bottom.
- Vertical targets (youtube-short, instagram-reel, instagram-story-video, tiktok-video, 1080x1920): the platform covers the top, the bottom and the right edge. Keep text above the bottom band (about 20-25% of the height) and clear of the right side buttons. Call studio_destination_presets for the exact insets of the chosen target; do not guess.
- Set the insets as CSS variables on #root and position everything with them, so a target change is one edit:
  #root { --safe-t: 120px; --safe-b: 380px; --safe-l: 64px; --safe-r: 120px }
  (replace with the values the preset returns, in pixels of the canvas)

Grid
- Landscape 1920 wide: 12 columns, outer margin 100 px, gutter 24 px. column = (width - 2*margin - 11*gutter) / 12. Use CSS grid with those values on a wrapper positioned inside the safe area.
- Vertical 1080 wide: 4 columns, margin 64 px, gutter 24 px.
- Space everything in multiples of 8 (8, 16, 24, 32, 48, 64).

Focal point
- One focal point per frame. Put it on a thirds power point (x at 33% or 67%, y at 33% or 67%) or dead center for a single statement.
- Rank by size, then contrast, then color, then position. If two things compete, shrink or dim one.
- Reserve negative space: at least a third of the frame stays empty on text scenes.

Enter and exit
- New content enters from the right or below, back and undo go the reverse way. Enter from the nearest edge.
- No element travels more than about a third of the frame without a change in scale or opacity; long travel reads as a blur.
- Entrance ease-out 0.3-0.6 s, exit ease-in 0.2-0.4 s.

Camera moves (2D)
Put the scene content in a wrapper div called the camera and animate the wrapper, never each child:
  tl.fromTo("#cam", { scale: 1, x: 0, y: 0 }, { scale: 1.12, x: -40, y: -20, duration: 4, ease: "power1.inOut" }, 0)
- One move per beat: push in, pull out, pan or follow. Ease in-out. Slow is premium (3-6 s, 5-12 percent scale); quick whips are for energetic cuts.
- Parallax: split into background, middle, foreground layers. Move them by different amounts: background 0.3x, middle 1x, foreground 1.6x of the camera shift. Background gets blur or low contrast.
- Set transform-origin on the focal point so scale pushes toward it.
- Use transform only (x, y, scale, rotation), never top/left.

One composition, many aspects
- Design 16:9 master with the key content inside the center band. For 9:16 RESTACK (headline on top, visual in the middle, caption lower) instead of cropping. 1:1: keep the center square.
- Build the layout with the target's width and height in data-width and data-height; do not scale a 1920 layout down with CSS zoom.

Checks
- Render a still, overlay the safe area mentally: nothing important inside the keep-out bands.
- Check the first and last frame of every move for clipping at the canvas edge (overflow is hidden, so cut-off text is silent).`,
}
