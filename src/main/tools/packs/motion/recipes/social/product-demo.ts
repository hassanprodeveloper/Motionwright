import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-product-demo',
  title: 'Product demo from screenshots with a cursor',
  group: 'social',
  useWhen:
    'Show how an app works from screenshots: device frame, animated cursor, click ripples, zooms and feature captions.',
  tags: ['product demo', 'screenshot', 'cursor', 'click', 'zoom', 'device frame', 'saas', 'app'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/ecommerce-video-skills',
    skill: 'product-demo-video',
    commit: '18bdc66',
  },
  body: `Adapted from iart-ai/ecommerce-video-skills (MIT) product-demo-video; rewritten for GSAP.

Why screenshots, not recordings
- A cursor you animate follows an eased path to an exact point; a real recording wanders. One changed screen means swapping one image, not re-recording.
- Ask the user for screenshots at 2x size (crisp when zoomed) and place them in assets/ (elements with ref and as). Never invent UI you cannot see; ask for the screens.

The demo loop (per step, about 4-6 s)
- Settle 0.5-1 s: the screen sits still so the eye can orient.
- Cursor travels 0.4-0.8 s on an ease-in-out path to the target.
- Click 0.2-0.3 s: ripple plus the next screen or state on the same frame.
- Zoom to the focal region 1-2 s in, hold 2-4 s; 2x is enough.
- Caption one benefit while the zoom holds ("One-click export").

Frame the screenshot
- A device frame (rounded rect with a thin bezel, or a browser bar with three dots) drawn in CSS around the image. The frame floats on a soft gradient with a drop shadow. Keep it at 80-90 percent of the width.
- Slight perspective tilt (rotateY 6 degrees) is fine at the start; flatten it as the zoom begins.

Cursor and click
- The cursor is an SVG arrow inside an absolutely positioned div. Positions are screen coordinates measured from the screenshot at write time.
  tl.to(".cursor", { x: targetX, y: targetY, duration: 0.6, ease: "power2.inOut" }, t)
  tl.fromTo(".ripple", { scale: 0, opacity: 0.6 }, { scale: 1.6, opacity: 0, duration: 0.4, ease: "power2.out" }, t + 0.6)
  tl.to(".cursor", { scale: 0.88, duration: 0.08, yoyo: true, repeat: 1 }, t + 0.58)
- For an arc, tween x and y with different eases (power1.out and power2.inOut).

Zoom to a region
- Put the frame in a wrapper; tween the wrapper's scale and x/y so the target point becomes the centre: x = (centreX - targetX) * scale, y likewise, transformOrigin "0 0". 1.8-2.2 scale, 1-1.5 s, power3.inOut.

Callouts and captions
- A feature caption: one phrase, 48-64 px, a pill behind it, bottom third. A callout is a rounded outline that draws around the target (animate stroke-dashoffset on an SVG rect) plus a short label.

Screen to screen
- Push or slide for "next step", cross-zoom to jump into detail, crossfade for context changes, match-cut when the same card exists in both screens. Overlap the old and new screens by 0.3 s.

Length and ending
- 20-45 s for 4-6 steps. End on the product name and one call to action, held 2 s.

Check
- Frame at each click time: the ripple sits exactly on the intended control; the caption does not cover the control; no screenshot is blurry at zoom (otherwise ask for a bigger one).`,
}
