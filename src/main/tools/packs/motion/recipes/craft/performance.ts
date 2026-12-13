import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-performance',
  title: 'Fast, frame-exact rendering',
  group: 'craft',
  useWhen:
    'A render is slow, stutters or looks different between frames; or before using blur, shadows, big layers or many elements.',
  tags: [
    'performance',
    'transform',
    'opacity',
    'layout',
    'render',
    'frame-exact',
    'gpu',
    'stutter',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/web-animation-skills',
    skill: '60fps-animation',
    commit: '4aeef54',
  },
  body: `Adapted from iart-ai/web-animation-skills (MIT) 60fps-animation; rewritten for headless-Chrome video rendering.

Why it matters here: the renderer seeks the paused timeline and captures every frame. Heavy styles make each capture slow, and anything that is not a pure function of time makes frames differ.

Animate only transform and opacity
- Move with x, y, xPercent, yPercent (GSAP writes transform). Never animate left, top, margin, padding.
- Resize with scale. For a true size change without stretching text, scale a background layer and keep the text in a separate unscaled sibling, or use the wrapper technique in craft-ui-morph.
- Fade with opacity. Color changes are acceptable for a few elements; for many, cross-fade two layers.

Costly styles (use sparingly, never on many elements, never animated)
- filter: blur() on large areas, backdrop-filter, box-shadow with large blur, mix-blend-mode, SVG filters, huge border-radius on large images.
- Instead: pre-render the effect. A blurred background is a single image file blurred in advance and placed in assets/. A shadow is a pseudo-element with the shadow set once, then only its opacity animated.
- If you must blur, animate it on at most one element and keep its box small.

Avoid layout thrash
- Do not read layout (offsetWidth, getBoundingClientRect) inside onUpdate or after writes in a loop. Measure once at setup, store numbers, then animate from the stored numbers.
- Do not toggle display, add or remove DOM nodes during the timeline. Create every element up front and show it with opacity or visibility at its clip time.
- Fonts: wait is not possible at render; use @font-face from placed font files so metrics are fixed from the first frame, and set explicit line-height and widths so text does not reflow.

Keep the page light
- Fewer than about 150 animated elements at once. Split a 500-letter text into words, not letters, unless the effect needs it; hide off-screen groups with visibility hidden outside their clip.
- Images: resize to the canvas size or less before placing them (a 6000 px photo costs decode time every frame). Use WebP or JPG for photos, SVG for icons.
- will-change: transform only on the few large layers that move all the time; do not set it on everything.
- Large looping backgrounds: a short loop file or a transform-only drift of one big layer, not a particle system of hundreds of nodes.

Frame-exactness
- One paused timeline, registered as window.__timelines["main"]. Set initial states with tl.set so any seek gives the right frame.
- No setTimeout, setInterval, requestAnimationFrame loops, gsap.delayedCall, Date.now, or Math.random. If you need randomness, use a seeded function:
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
  Same i always gives the same value, so every render matches.
- No CSS animations or transitions or infinite loops started by the page; all motion lives in the timeline. A looping ambient motion uses a finite repeat count that fits the duration: repeat: Math.floor(total / cycle) - 1.
- No network. All files local in the work folder.

Diagnose a slow render
1. Remove backdrop-filter, filters and shadows first; render a draft; compare time.
2. Reduce element count and image sizes.
3. Shorten the duration or the canvas only if the target allows; otherwise render in segments.
4. After each change, scrub three frames and confirm visuals did not change.`,
}
