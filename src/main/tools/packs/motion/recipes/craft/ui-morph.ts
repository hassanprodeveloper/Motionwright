import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-ui-morph',
  title: 'One-container UI morph sequence',
  group: 'craft',
  useWhen:
    'A product-style UI loop: one container morphs from button to loader to success to chart and back; or any shape-shifting container.',
  tags: ['ui', 'morph', 'button', 'loader', 'success', 'chart', 'container', 'micro-interaction'],
  libs: [],
  source: { kind: 'original' },
  body: `Original recipe for Motionwright (no external source). 8 s, 1280x720, one container, five states.

Concept
A single rounded container changes shape and content: button (Get started) to loader to success check to small chart card, then returns to the button. Every change takes 250-450 ms with ease-out, and states hold between changes. The container never disappears; only its size, radius and inner content change.

Timeline (seconds)
- 0.0-1.2: button state visible and still; a soft press at 1.0 (scale 1 to 0.96 to 1, 0.2 s).
- 1.2-1.6: button to loader. Container 360x96 radius 48 shrinks to 96x96 circle. Label fades out in the first 0.15 s.
- 1.6-3.0: loader. A ring spins (continuous rotation, linear, finite repeats).
- 3.0-3.4: loader to success. Container turns to the success color; ring fades; check draws on (stroke dash technique, 0.35 s).
- 3.4-4.4: hold success.
- 4.4-4.85: success to chart. Container grows to 560x320 radius 28; check fades out first (0.15 s); chart bars rise after the container has grown (stagger 0.06 s, 0.3 s each).
- 4.85-6.8: hold chart; bars breathe by 3 percent height or a value label counts up.
- 6.8-7.25: chart to button. Bars drop and fade (0.2 s), container shrinks back to 360x96, label fades in.
- 7.25-8.0: hold button, ready to loop.

Structure
Root 1280x720, solid dark background. A stage div is centered with flex or fixed offsets. Inside it:
  #box (the container, position absolute, centered at 640,360 via left 50% top 50% and xPercent -50, yPercent -50)
    .label, .ring (svg), .check (svg path pathLength=1), .chart (div with .bar children)
All content layers sit at fixed positions in #box and are shown or hidden only with opacity.

GSAP technique: the container size
Animating width, height and borderRadius on one element is acceptable here because it is a single element on a small area and the render is frame-by-frame. To keep text and icons from stretching or reflowing, follow these rules:
- Animate only #box width, height and borderRadius (and background-color). Never scale #box.
- Content layers have fixed pixel sizes and are centered; they do not depend on the box size. Set overflow hidden on #box so growing content never spills.
- Fade out the old content BEFORE the box changes shape and fade the new content in AFTER the box lands (about 60 percent through). The overlap with the shape change must be empty or the content will clip.
Fallback with only transforms (use if the draft is slow): keep #box at the largest size and clip it with clip-path: inset(...) round R animated through gsap's clipPath string; content layers stay unscaled.

Code skeleton
  const tl = gsap.timeline({ paused: true })
  const EASE = "power3.out"
  tl.set(".ring,.check,.chart", { opacity: 0 })
  tl.to(".label", { opacity: 0, duration: 0.15 }, 1.2)
  tl.to("#box", { width: 96, height: 96, borderRadius: 48, duration: 0.4, ease: EASE }, 1.2)
  tl.to(".ring", { opacity: 1, duration: 0.2 }, 1.55)
  tl.to(".ring", { rotation: 720, duration: 1.4, ease: "none", transformOrigin: "50% 50%" }, 1.6)
  tl.to(".ring", { opacity: 0, duration: 0.15 }, 3.0)
  tl.to("#box", { backgroundColor: "#16a34a", duration: 0.3, ease: EASE }, 3.0)
  tl.fromTo(".check", { strokeDasharray: 1, strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, duration: 0.35, ease: EASE }, 3.1)
  tl.to(".check", { opacity: 0, duration: 0.15 }, 4.4)
  tl.to("#box", { width: 560, height: 320, borderRadius: 28, backgroundColor: "#1e293b", duration: 0.45, ease: EASE }, 4.4)
  tl.to(".chart", { opacity: 1, duration: 0.2 }, 4.7)
  tl.fromTo(".bar", { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.3, ease: EASE, stagger: 0.06 }, 4.75)
  // return: bars and chart out at 6.8, box back to 360x96 at 6.9, label in at 7.2
  window.__timelines["main"] = tl
The ring spins two turns in 1.4 s (1.6 to 3.0, linear) with no repeat property, so nothing runs past its time.

Checks for clipping
- Scrub frames at 1.3, 1.45, 3.1, 4.5, 4.7, 6.9, 7.1: no text outside the box, no bar crossing the border, check inside the circle with margin of at least 12 px.
- At the end frame (8 s) the state equals frame 0 so the video loops cleanly.
- Chart numbers or labels fit inside the box at 560x320 with at least 24 px padding.
- All eases are ease-out (or none for the spin) and every shape change lasts 0.25-0.45 s.`,
}
