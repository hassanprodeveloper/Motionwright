import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'data-animated-infographic',
  title: 'Animated infographic',
  group: 'data',
  useWhen:
    'A statistics or report page that builds on screen: icons, key numbers, connectors, sections in order.',
  tags: ['infographic', 'statistics', 'key numbers', 'icons', 'report', 'stagger', 'counter'],
  libs: ['d3'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/data-animation-skills',
    skill: 'animated-infographic',
    commit: '49b0d47',
  },
  body: `Adapted from iart-ai/data-animation-skills animated-infographic (MIT); rewritten for HyperFrames and GSAP.

Libraries
- libs ["d3"] places libs/d3.js (global window.d3). Use it only for scales and number formatting (d3.scaleLinear, d3.format, d3.arc for donut slices). GSAP does all the motion.

Rule 1: design the static frame first
Lay out the finished infographic as plain HTML/SVG on a grid, look at it as a still (video_verify frame at the last second), and only then animate it in. If the end frame is cluttered, no motion will save it.

Hierarchy gives the reveal order
1. Title (large, one line).
2. The biggest number or the hero visual.
3. Supporting stats in reading order (left to right, top to bottom).
4. Source line and logo last, held 2 s.
One section per beat; each beat is a group with class clip, data-start, data-duration and data-track-index.

The cascade
  const items = gsap.utils.toArray('#stats .stat')
  tl.from(items, { y: 40, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.12 }, 1.0)
Stagger 0.08-0.15 s; more than 8 items in one stagger feels slow, so split into two beats.

Icon pop
- Inline SVG icons, never emoji. tl.from(icon, { scale: 0, transformOrigin: '50% 50%', duration: 0.45, ease: 'back.out(1.7)' }).
- Same icon style everywhere (stroke width, corner radius).

Key numbers that settle
  const n = { v: 0 }
  tl.to(n, { v: 2840000, duration: 1.4, ease: 'power2.out', onUpdate: () => { el.textContent = d3.format(',.0f')(n.v) } }, 1.2)
Set the exact final string after the tween ends via a second tl.set so the figure is never rounded wrong. Use font-variant-numeric: tabular-nums.

Donut or bar for a share
- Donut: d3.arc()({ innerRadius: 120, outerRadius: 170, startAngle: 0, endAngle: 2 * Math.PI * share }) once per slice; animate the angle with a proxy and redraw d on update, or reveal with a circular clip.
- Bar: scaleX from 0 with transformOrigin left, ease power3.out, 0.7 s.

Connectors and flow
- Lines between items: path with pathLength="1", stroke-dasharray 1, tween strokeDashoffset 1 to 0 (0.5 s) after both ends have appeared.

Pacing and look
- About 6 words per beat plus the number; numbers are the headline, labels small.
- Pick ground and one accent from the subject or brand, not a default dark navy with neon. No step numbers or progress chrome.
- Hold each finished beat 1-2 s before the next enters; overlap exits and entrances by 0.2-0.3 s.

Checklist
- Every number on screen equals the data you were given (frame check at the end of each beat).
- Text inside the safe area, 4.5:1 contrast, no overflow in long labels (shorten, or lower font-size).
- Source line present if the user gave a source.`,
}
