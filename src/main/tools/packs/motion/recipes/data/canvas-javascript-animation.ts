import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'canvas-javascript-animation',
  title: 'Canvas-drawn animation (frame-exact)',
  group: 'craft',
  useWhen:
    'A short film or generative piece drawn entirely in code on a 2D canvas, deterministic at any frame.',
  tags: [
    'canvas',
    'javascript',
    'generative',
    'procedural',
    'code-drawn',
    'seeded random',
    'frame-exact',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/javascript-animation-skills',
    skill: 'javascript-animation',
    commit: '096fc18',
  },
  body: `Adapted from iart-ai/javascript-animation-skills javascript-animation (MIT); the frame model is rewritten for HyperFrames, which seeks a paused GSAP timeline.

Model
Every frame is drawn in code. The renderer seeks the timeline to time t and captures the page, so the picture must be a pure function of t. No requestAnimationFrame loop, no setInterval, no Date.now, no performance.now, no Math.random.

KEY TECHNIQUE: one proxy for the whole film
Tween a proxy object linearly over the full duration on the paused timeline and redraw in onUpdate.
  const W = 1920, H = 1080, DURATION = 12
  const canvas = document.getElementById('c')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const proxy = { t: 0 }
  function draw(t) {
    ctx.clearRect(0, 0, W, H)
    // everything below depends only on t (seconds) and constants
  }
  const tl = gsap.timeline({ paused: true })
  tl.to(proxy, { t: DURATION, duration: DURATION, ease: 'none', onUpdate: () => draw(proxy.t) }, 0)
  window.__timelines = window.__timelines || {}
  window.__timelines['main'] = tl
  draw(0)
Seeking to any time fires onUpdate with the right proxy.t, so draw(t) runs for exactly that moment, forward or backward.

Pure draw rules
- Seeded RNG only: a small generator such as mulberry32(seed). Recreate it inside draw (or pre-compute arrays once at load); never keep running state across frames.
    function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
- No simulation that accumulates per frame (particles integrated step by step). Use closed forms: position = start + velocity * t + 0.5 * g * t * t, or noise sampled at t.
- Easing as functions of progress: const e = (x) => 1 - Math.pow(1 - x, 3); progress = clamp((t - t0) / len, 0, 1).
- Scenes: if (t < 4) sceneA(t) else if (t < 8) sceneB(t - 4) else sceneC(t - 8). Cross-fade by drawing both with globalAlpha.

Structure of a short film
- Plan beats in seconds first: 0-1 hook, then 3-4 scenes of 2-4 s, ending hold 1.5 s.
- Draw with shapes, paths, gradients and text; use ctx.save and ctx.restore around each element. Canvas text uses fonts that are already loaded (system or @font-face from assets/).
- Use fractional pixel sizes sparingly; set ctx.imageSmoothingEnabled for images from assets/ (load them via Image with src set from the local file before building the timeline; draw only after load).

The look
- Decide ground and colour from the subject; avoid the default dark navy with glow. Large subject, few words, no step numbers, no chrome.
- Motion has intent: ease in and out, overlap, one focal point.

Self-check
- Use video_verify frames at start, middle, end and at each scene cut. Frame at time T drawn twice must be identical (purity). Nothing blank, nothing clipped, nothing slow (draw under about 30 ms; limit shadowBlur and huge particle counts).
- Text on the canvas is invisible to the text checks; if the video must contain readable text consider HTML text over the canvas.`,
}
