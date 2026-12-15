import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-photo-slideshow',
  title: 'Photo slideshow with Ken Burns',
  group: 'social',
  useWhen:
    "A set of the user's photos turned into a smooth video with slow zooms, pans, transitions and optional captions.",
  tags: [
    'slideshow',
    'photos',
    'ken burns',
    'gallery',
    'images',
    'transitions',
    'memories',
    'product photos',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/ecommerce-video-skills',
    skill: 'photo-slideshow',
    commit: '18bdc66',
  },
  body: `Adapted from iart-ai/ecommerce-video-skills (MIT) photo-slideshow; rewritten for GSAP.

The one rule
- Every photo moves, slowly and continuously, for its whole time on screen. A still photo with a hard cut looks cheap; a slow zoom with a soft transition looks produced.

Photos
- Use only the photos the user gives you, placed in assets/ (elements with ref and as). Never invent photos. Name them in order (assets/01.jpg ...) so the order is explicit.
- 3-5 s per photo (2-3 s for a fast montage). Total = count x time per photo minus the overlaps.

Per-photo Ken Burns
- Zoom: in 1.0 to 1.12 or out 1.12 to 1.0. Over 1.15 feels like a crash zoom.
- Pan: one of left, right, up, down or diagonal, 3-6 percent of the frame. Pick the direction from the photo index (index modulo 5), never all the same, never random.
- Ease: "sine.inOut" or "none"; Ken Burns has no jolt.
- Anchor: set transform-origin toward the subject (a face, the product) so it stays in frame.

  photos.forEach((p, i) => {
    const t = i * (hold - overlap)
    tl.fromTo(p.el, { scale: 1.0, xPercent: dir[i % 5].x, yPercent: dir[i % 5].y }, { scale: 1.12, xPercent: 0, yPercent: 0, duration: hold + 0.4, ease: "sine.inOut" }, t)
  })

Transitions between photos (0.4-0.8 s overlap)
- Crossfade: default, calm. Overlap clips by the same amount (next clip data-start = previous end - overlap).
- Slide push: next photo enters from the right (xPercent 100 to 0, power3.inOut), old one moves -30.
- Zoom through: old scales to 1.3 while fading, new starts at 0.9. Use one transition type per video, or at most two.

Beat sync
- With a music track, put slide changes on beats (the user supplies the BPM or beat times). Without beat data, keep a constant rhythm.

Mixed aspect ratios
- Blurred pad (default): the photo fits inside the frame and a scaled, blurred copy (object-fit cover, blur 40 px, scale 1.2) fills the bars.
- Fill (cover): photo fills the frame, edges cropped, when the shapes roughly match.
- Fit on a solid or gradient ground when every pixel matters (documents, art).

Captions, dates, intro and outro
- A small caption or date per photo: bottom third, fade in 0.3 s after the photo starts, out before the transition. Contrast against the photo needs a scrim (a dark gradient 40 percent opacity).
- Title card for 2 s at the start, end card for 2 s at the end; same fonts and accent.

Template from a folder
- The list of photos and captions is data; generate clips and tweens in a loop. Keep all timing in two constants (hold, overlap).

Check
- Seek to the middle of two overlaps: both photos visible and the transition smooth; a mid-photo frame: no letterbox gaps or blank edges at the largest scale.`,
}
