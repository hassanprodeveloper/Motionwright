import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-art-direction',
  title: 'Art direction and motion language',
  group: 'craft',
  useWhen:
    'Before building any video: lock the tone, motion personality and one set of rules so every scene feels consistent.',
  tags: [
    'art-direction',
    'motion-language',
    'tone',
    'pacing',
    'consistency',
    'personality',
    'restraint',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'motion-art-direction',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills (MIT) motion-art-direction; rewritten for HyperFrames and GSAP.

Rule: decide the motion language first, then animate to it. Direction is mostly subtraction: choosing what NOT to move.

Step 1. One-line intent
Audience, one message, platform, length, three mood words. Write it in the brief (studio_update_brief) so every later choice can point back to it.

Step 2. Pick ONE personality and commit
| Personality | Duration unit | Ease | Overshoot | Cut rhythm |
| Premium | 0.5-0.9 s | power3.inOut, expo.out | none | long holds, 3-5 s scenes |
| Corporate | 0.3-0.5 s | power2.out | none | steady, 3-4 s scenes |
| Playful | 0.3-0.6 s | back.out(1.6) | yes, small | 1.5-3 s, bouncy staggers |
| Energetic | 0.15-0.35 s | expo.out, power4.out | hard snaps | 0.5-1.5 s cuts on beats |
Mixing personalities inside one video is the most common cause of "inconsistent".

Step 3. Write the motion language (keep it in the plan, studio_update_plan)
- Easing: one entrance ease, one exit ease, one move ease.
- Time unit: one base duration; others are 0.5x or 2x of it.
- Transition family: one (push, fade-through, wipe, scale-through). Do not use three.
- Stagger step: one value (0.06 s is a good default).
- Intensity: how far things travel (24-60 px for UI, up to a full frame only for transitions).

Step 4. Rank what moves
- Hero (one per scene): the element the eye must land on. Gets the biggest, slowest, most eased move.
- Support: labels, secondary cards. Smaller travel, arrive after the hero by 0.1-0.2 s.
- Texture: background drift, grain, glow. Very slow (20-40 s per cycle), low contrast, never competes.

Step 5. Restraint pass
For every moving element ask: what does this motion say? If the answer is "nothing", make it static. Keep at most one thing in strong motion at a time. A held frame with a slow drift is better than constant activity.

Step 6. Direction notes per scene (not keyframes)
Scene 2 (4 s): hero = price card. Enters from below on power3.out, 0.5 s. Support text follows 0.15 s later. Background holds. Exit: fade-through to scene 3.

Step 7. Consistency audit
Scrub each scene start, middle and end. Check against the written language: same eases, same durations, same transition. Fix the outlier, not the rule.

Pointers
- Timing numbers and easing details: recipe craft-timing-easing.
- Brand-driven tokens: craft-brand-motion. Palette: craft-color-motion. Frame layout: craft-shot-composition.
- Hook inside the first 1-2 s; hold the last frame (CTA or logo) at least 2 s.`,
}
