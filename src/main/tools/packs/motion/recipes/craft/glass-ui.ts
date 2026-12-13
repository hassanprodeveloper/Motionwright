import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-glass-ui',
  title: 'Frosted glass UI cards',
  group: 'craft',
  useWhen:
    'Making translucent frosted-glass cards, panels or pills over a gradient or photo background.',
  tags: ['glass', 'glassmorphism', 'blur', 'card', 'ui', 'frosted', 'backdrop', 'panel'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/web-animation-skills',
    skill: 'glassmorphism',
    commit: '4aeef54',
  },
  body: `Adapted from iart-ai/web-animation-skills (MIT) glassmorphism; rewritten for GSAP in headless Chrome.

Four ingredients; use all four or it looks like a plain translucent box
1. Frost: backdrop-filter blur with saturate.
2. Translucency: a fill with alpha 0.08-0.18.
3. Edge: a 1 px border brighter than the fill, with a lit top-left corner.
4. Depth: a layered shadow plus inset highlight.

  .glass {
    background: rgba(255, 255, 255, 0.12);
    -webkit-backdrop-filter: blur(18px) saturate(160%);
    backdrop-filter: blur(18px) saturate(160%);
    border: 1px solid rgba(255, 255, 255, 0.28);
    border-radius: 24px;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.4), inset 0 -1px 0 rgba(0, 0, 0, 0.12);
  }
Dark glass: fill rgba(0,0,0,0.3), softer highlight (inset alpha 0.2).

The backdrop must be busy
backdrop-filter only blurs what is behind the element. Over a flat color it shows nothing. Give the scene a background of overlapping soft color blobs (radial-gradients, or a placed image from assets/) and put a few shapes or an image where the glass sits so the frost shows.

Headless Chrome rules
- backdrop-filter renders in headless Chrome but is costly. Use it on at most 3-4 panels at once, keep blur at 12-24 px, and do not animate blur or backdrop-filter. Check a rendered frame to confirm the frost is visible.
- backdrop-filter can stop frosting when an ancestor has opacity below 1, filter or mask. Animate opacity on the glass element itself, never on a parent, and check a frame in the middle of the fade.
- Place text on glass with contrast checked against the brightest backdrop behind it: use white text with a faint text-shadow 0 1px 12px rgba(0,0,0,0.25), and test 4.5:1. Add a rgba(0,0,0,0.18) tint to the glass if the backdrop is bright.
- Do not stack glass on glass more than twice.

Motion (transform and opacity only)
- Enter: y 40 to 0, opacity 0 to 1, scale 0.96 to 1, 0.6 s power3.out. Stagger cards by 0.08 s.
- Float: a slow idle drift of y by 6 px on a 4 s sine ease, with a finite repeat count that fits the duration.
- Specular sweep: a pseudo-element with a diagonal white-to-transparent linear-gradient (opacity 0.25), animate its x across the card in 1.2 s, once per reveal. Use overflow hidden with the card radius to clip it.
- Background drift: animate the color blobs behind with slow x and y moves (20-40 px over 8-12 s), power1.inOut. This makes the frost visibly react.

Structure
  <div class="clip" data-start="1" data-duration="6" data-track-index="1">
    <div class="glass card">...</div>
  </div>
Cards use fixed pixel sizes inside the safe area, never percentages of unknown parents.

Checks
- Render a frame: frost visible, edge visible, text readable.
- Look at the first frames of the entrance for flicker of the blur.
- No external image or font URLs; backgrounds from assets/ or CSS gradients only.`,
}
