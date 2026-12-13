import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-countdown',
  title: 'Frame-exact countdown with flip digits',
  group: 'social',
  useWhen:
    'A countdown or starting-soon screen, sale timer or animated counter that must hit zero on an exact frame.',
  tags: ['countdown', 'timer', 'digits', 'flip', 'starting soon', 'sale', 'launch', 'loop'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/tiktok-video-skills',
    skill: 'countdown-video',
    commit: '51e1a78',
  },
  body: `Adapted from iart-ai/tiktok-video-skills (MIT) countdown-video; rewritten for HyperFrames and GSAP.

The one rule
- The number comes from the timeline clock, never from a tick. No setInterval, setTimeout, Date.now or requestAnimationFrame in the composition: they drift and break frame-exact rendering.
- Remaining time is a pure function of timeline time: remaining = total - t. A late frame fixes itself on the next frame.

Simplest frame-exact build: one flip per second, scheduled on the timeline
- For a countdown from N seconds, write N+1 digit states. For each whole second s from N down to 0, place a tween at time (N - s).
- Layout: each digit slot is a fixed-size box with overflow hidden and two stacked spans (current, next).

  const N = 10
  for (let s = N; s > 0; s--) {
    const t = N - s
    tl.fromTo(".digit-" + (s - 1), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.25, ease: "power3.out" }, t)
    tl.to(".digit-" + s, { yPercent: -100, opacity: 0, duration: 0.25, ease: "power2.in" }, t)
  }

- Simple version: one element per second value ("10", "9", ... "0"), each a clip with data-start = N - s and data-duration = 1. The clip system shows and hides them; the tweens only add the motion.
- Show ceil of the remaining time so "1" stays for its full second and zero lands on the exact end frame.

Multi-field timers (mm:ss, hh:mm:ss, dd:hh:mm:ss)
- Use mm:ss under an hour, hh:mm:ss for same-day events, dd:hh:mm:ss for launches. Drop leading units that are zero.
- Precompute the strings at write time for every second, then give each string its own clip, or animate only the digits that change (units every second, tens every ten seconds, minutes every 60).
- Use tabular numbers (font-variant-numeric: tabular-nums) and fixed-width slots so the layout never jitters.

Digit motion
- Roll: old digit slides up and out, new digit slides up from below, 0.2-0.3 s, power3.out.
- Flip: rotateX 0 to -90 on the old half, 90 to 0 on the new half, perspective 800 px on the parent.
- Final second: scale 1.0 to 1.25 with a colour change to the accent, then a white flash on zero.

Looping background
- Background gets slow continuous motion (gradient drift or rotating rings, ease "none") with a period that divides the length, so a looped export has no jump.

Design
- Digits are the hero: 25-40 percent of the canvas height, one accent colour, label under it ("until launch").
- Keep the digits inside the safe area of the target.

Check
- Seek to exactly 0, 1, N-1 and N seconds: the digit matches N - t each time, and the last frame shows zero.`,
}
