import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-timing-easing',
  title: 'Timing, easing and the twelve principles',
  group: 'craft',
  useWhen: 'Any motion feels floaty, robotic or rushed; apply before polishing a composition.',
  tags: ['timing', 'easing', 'principles', 'squash', 'anticipation', 'polish', 'natural'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'animation-principles',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills (MIT) animation-principles; rewritten for GSAP timelines.

Rules
- Ease everything that starts or stops. Linear only for continuous motion (a scrolling ticker, a rotating dial).
- Entrances ease out (power3.out, expo.out): fast start, soft landing. Exits ease in (power2.in), shorter than the entrance.
- Natural movement overshoots a little: back.out(1.4) for pops, elastic.out(1, 0.5) only for playful brands.
- Duration by distance and weight: small UI moves 0.2-0.35 s, full-screen moves 0.5-0.8 s, heavy objects slower. Never everything at the same duration.
- Stagger groups by 0.05-0.12 s in reading order. Stagger from the focal item outward for grids.
- Anticipation: before a big move, a 0.1-0.15 s counter-move (scale 0.96 then launch). Follow-through: let trailing parts settle 0.1 s later than the main body.
- Squash and stretch for bounces only: scaleY 0.85 on impact, 1.1 on the stretch, volume kept (scaleX moves the other way).
- Arcs beat straight lines for organic things: animate x and y with different eases to curve the path.
- Hold: after a key reveal, hold still 0.4-1 s. Motion needs rests to read.
- Secondary motion (a 2 percent drift on the background, a slow scale on a held photo) keeps held frames alive.

GSAP patterns
- Always build one paused timeline and place tweens with absolute positions: tl.from(el, { y: 40, opacity: 0, duration: 0.5, ease: "power3.out" }, 1.2).
- Use tl.set for initial hidden states so seeking to any frame is correct.
- Never use gsap.delayedCall, setTimeout or random values without a seed: renders must be frame-exact.

Check
- Scrub three frames: just before, during and just after each move. Nothing may pop, overlap illegibly or sit half-faded at a hold.`,
}
