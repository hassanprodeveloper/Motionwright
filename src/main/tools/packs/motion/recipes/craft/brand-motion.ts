import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-brand-motion',
  title: 'Brand motion tokens from the brand kit',
  group: 'craft',
  useWhen:
    'A brand kit is applied or a series needs the same look: define named duration and easing tokens and use only them.',
  tags: ['brand', 'tokens', 'duration', 'easing', 'consistency', 'brand-kit', 'motion-system'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/freelance-motion-skills',
    skill: 'brand-motion-guidelines',
    commit: 'fbee875',
  },
  body: `Adapted from iart-ai/freelance-motion-skills (MIT) brand-motion-guidelines; rewritten for Motionwright.

Idea: if a motion cannot name the token it uses, it is a one-off, and one-offs make a video feel inconsistent. Define tokens once at the top of the script and use only them.

Take from the brand kit (brand_get)
- Colors: palette hex by role. Fonts: heading and body family. Tone and voice notes (advisory) decide the personality below.
- The kit has no timing fields. Derive tokens from its tone: premium, calm, luxury = Premium; friendly, fun = Playful; bold, sport, gaming = Energetic; trust, finance, B2B = Corporate (see craft-art-direction). If the kit tone is blank, ask the user one question (studio_ask_questions) or default to Corporate and say so.

Token table (starting values; scale all durations together for the personality)
Durations
- instant 0.1 s: color or opacity feedback
- fast 0.2 s: small UI, exits
- base 0.4 s: standard entrance
- slow 0.7 s: hero or full-frame
- slower 1.1 s: brand moments, logo reveal
Easings
- enter: power3.out (decelerate)
- exit: power2.in (accelerate), use one step shorter duration than the entrance
- move: power2.inOut (a thing moving inside the frame)
- emphasis: expo.out (brand moments)
- spring: back.out(1.5) (Playful only, sparingly)
- loop: none (linear, only for continuous motion)
Stagger: 0.06 s. Hold after a reveal: 0.6 s.
Personality multipliers: Premium x1.4 durations; Corporate x1; Playful x0.9 with spring; Energetic x0.6.

Code pattern
  const D = { instant: 0.1, fast: 0.2, base: 0.4, slow: 0.7, slower: 1.1 }
  const E = { enter: "power3.out", exit: "power2.in", move: "power2.inOut", emphasis: "expo.out" }
  const STAGGER = 0.06
  tl.from(".title", { y: 40, opacity: 0, duration: D.slow, ease: E.emphasis }, 0.4)
  tl.from(".item", { y: 24, opacity: 0, duration: D.base, ease: E.enter, stagger: STAGGER }, 1)
Use D and E everywhere. No raw numbers or eases in tweens. A reviewer should be able to grep for any ease string not in E.

Logo motion rules
- The logo may fade, scale from 0.9 to 1, or draw on. It may not spin, bounce, stretch or change color unless the brand kit says so.
- Never alter the proportions or recolor the file; place the kit logo file from assets/.
- Hold the final logo at least 2 s, inside the safe area.

Feedback and state motion
- Success: scale 0.9 to 1 with emphasis ease, 0.3 s. Error: a 0.25 s horizontal shake of 8 px, no spring. Loading: continuous linear rotation or a looping progress bar built with a finite repeat count (not infinite) that ends at the composition duration.

Accessibility
- No more than 3 flashes per second, no full-screen strobing.
- Text stays readable for its duration; do not move body text while it is being read.

Checks
- Count distinct durations and eases in the file: every one maps to a token. Colors and fonts used are all from the kit (verify checks this).`,
}
