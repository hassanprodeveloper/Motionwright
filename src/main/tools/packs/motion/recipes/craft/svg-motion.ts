import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-svg-motion',
  title: 'SVG motion: draw-on, morph, path travel',
  group: 'craft',
  useWhen:
    'Animating icons, lines, signatures, maps or logos: stroke draw-on, shape change, or an object moving along a path.',
  tags: ['svg', 'stroke', 'draw-on', 'morph', 'motion-path', 'path', 'icon', 'line'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/web-animation-skills',
    skill: 'svg-animation',
    commit: '4aeef54',
  },
  body: `Adapted from iart-ai/web-animation-skills (MIT) svg-animation; rewritten for GSAP with no paid plugins.

Only the core GSAP file is loaded. Do not use DrawSVG, MorphSVG, MotionPath or SplitText plugins; the techniques below need none.

1. Stroke draw-on
Normalize every path to length 1 with pathLength, so no measuring is needed:
  <path class="draw" d="M10 80 C 60 10, 120 10, 170 80" pathLength="1" fill="none" stroke="#2b6cff" stroke-width="6" stroke-linecap="round" />
  gsap.set(".draw", { strokeDasharray: 1, strokeDashoffset: 1 })
  tl.to(".draw", { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.15 }, 0.5)
Erase: animate strokeDashoffset from 0 to -1 (continues the same direction) or to 1 (reverses).
Draw a partial segment (a moving highlight): strokeDasharray "0.2 1" and animate strokeDashoffset from 0.2 to -1.
Drawing direction follows the order of points in d; reverse the path data if it draws backwards.
Fill after the stroke: tl.to(".shape", { fillOpacity: 1, duration: 0.4 }, "-=0.3") with fill-opacity set to 0 first.

2. Path morph (no plugin)
GSAP can tween the d attribute only if both paths have the same number and type of commands. Author both shapes with the same structure (for example 4 cubic curves each: circle to rounded square):
  tl.to("#shape", { attr: { d: "M... (target path)" }, duration: 0.6, ease: "power2.inOut" }, 2)
For icons that switch (menu to close, play to pause) draw both with identical command lists. If the two shapes cannot share structure, cross-fade them instead: two paths stacked, opacity 1 to 0 and 0 to 1 with a slight scale, 0.3 s. That is cleaner than a broken morph.

3. Motion along a path
Without the MotionPath plugin, compute the position from the path and drive it with a progress value (pure function of time, frame-exact):
  const path = document.querySelector("#route")
  const len = path.getTotalLength()
  const p = { t: 0 }
  tl.to(p, { t: 1, duration: 3, ease: "power1.inOut",
    onUpdate: () => {
      const a = path.getPointAtLength(p.t * len)
      const b = path.getPointAtLength(Math.min(len, p.t * len + 1))
      gsap.set("#car", { x: a.x, y: a.y, rotation: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI })
    } }, 1)
The moving element is placed with transform-origin at its center (svgOrigin or a g wrapper with the shape centered on 0,0). Measure len once, outside the timeline. If the SVG is scaled by CSS, a and b are in SVG user units, so put the car inside the same svg element.
Draw the route and move the car together: use the same ease and duration on both so the car stays on the drawn tip.

4. Other
- Animate groups (g) with transform for a cheap pop or slide; animate strokeWidth sparingly.
- Gradients on strokes: define linearGradient in defs; animate gradientTransform or stop-color through attr if needed.
- Keep the viewBox fixed and size the svg with width and height in CSS pixels of the canvas.
- Text in SVG: convert to paths only when a font cannot be used; otherwise use HTML text above the SVG.

Checks
- Scrub frame 0: nothing visible before its draw-on starts (set initial states with gsap.set before the tweens).
- Check end frame: the stroke is complete and caps are not cut off by the viewBox (leave padding of half the stroke width).
- The file has no DrawSVG, MorphSVG or MotionPath imports and loads nothing besides the pinned GSAP script.`,
}
