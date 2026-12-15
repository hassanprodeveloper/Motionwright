import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'logo-animation',
  title: 'Logo reveal, stinger and loader',
  group: 'brand',
  useWhen:
    'Animate a logo: intro reveal, outro end card, transition stinger or a short looping loader.',
  tags: ['logo', 'reveal', 'stinger', 'intro', 'outro', 'loader', 'brand', 'svg', 'draw-on'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'logo-animation',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills logo-animation (MIT); rewritten for HyperFrames and GSAP.

Start from the logo pack outputs
- Use the logo files already made by the logo tools (SVG preferred) or the user's file in assets/. Do not redraw or recolour a user's logo. With a brand kit applied, use only its palette.
- Inline the SVG in the page so its paths can be animated individually. If you only have PNG, animate the whole image (scale, mask wipe, light sweep).

Core principle
A logo animation says one thing about the brand in 1-3 s: it assembles (precise), draws (crafted), pops (playful), or slides in (confident). Pick one idea, one easing family.

Technique map
- Stroke draw-on: for line logos. Set each path stroke-dasharray to its length, tween the offset to 0, then fade the fill in.
- Build-on with stagger: shapes enter from offscreen or scale from 0 in a cascade (0.06-0.1 s apart).
- Mask wipe: reveal the wordmark with clip-path inset(0 100% 0 0) to inset(0) over 0.6 s, expo.out.
- Light sweep: a skewed white gradient bar crossing the logo inside overflow hidden, 0.8 s, once.
- Morph-like: scale and rotate a simple shape into place (no plugin morph).

Quick start: stroke draw-on
  const paths = gsap.utils.toArray('#logo path')
  paths.forEach((p) => {
    const len = p.getTotalLength()
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len, fillOpacity: 0 })
    tl.to(p, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 0.3)
    tl.to(p, { fillOpacity: 1, duration: 0.4 }, 1.1)
  })

Quick start: build-on
  tl.from('#logo .shape', { scale: 0, rotation: -20, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(1.8)', stagger: 0.08 }, 0.2)
  tl.from('#wordmark', { yPercent: 100, opacity: 0, duration: 0.6, ease: 'expo.out' }, 0.9)

Formats
- Intro reveal (first 2-3 s of a video): do not make it slow; the hook still comes first. Total 1.5-2.5 s.
- Outro end card: logo centred, tagline small, hold at least 2 s after the reveal.
- Stinger (transition, 0.6-1.2 s): a shape covers the frame at the midpoint so the cut hides under it; place the scene change at that exact time.
- Loader: loop is not allowed in a video timeline; unroll N cycles (for example 4) as repeated tweens at fixed times, each cycle ending where it began.

Sound logo sync
- If there is a sound, align the key hit (the moment the logo locks) to the transient time from the audio tool; place that tween at the absolute time. Start the animation 0.1-0.3 s before the hit.

Delivery
- Transparent background is not supported by the renderer; use a solid brand-colour background, or place the logo over the video as an overlay clip in the main composition.
- Keep the logo inside the safe area, minimum clear space of half the logo height on each side.
- Frame-check the end state: logo exact, sharp, centred, and equal to the source artwork.

Pitfalls
- Glow and neon on a default dark navy reads as generated; use the brand colours.
- Do not animate filter blur or drop-shadow on many paths at once (slow render).`,
}
