import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'canvas-motion-background',
  title: 'Motion backgrounds on canvas',
  group: 'craft',
  useWhen: 'Mesh gradients, aurora, soft blobs or loopable abstract backgrounds behind text or UI.',
  tags: ['background', 'mesh gradient', 'aurora', 'blobs', 'loop', 'canvas', 'abstract', 'ambient'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'motion-background',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills motion-background (MIT); the shader ideas are rewritten as canvas 2D so no WebGL is needed.

Pick an approach
- Mesh gradient: 3-5 big soft radial blobs drifting slowly. Cheapest, calm.
- Aurora: stacked wavy bands with additive blending and blur.
- Grain and drift: a flat colour with slow large shapes plus fine noise.
- For true GLSL fragment shaders use the three-shader recipe instead.

Rules
- Background supports the foreground: lower contrast than the text, 4.5:1 for the text on the worst frame.
- Colours from the brand kit or the subject, 2-4 hues close together; never default navy plus purple-blue neon.
- Slow: one drift cycle at least 8 s. Fast backgrounds fight the message.
- Loop: when the video is longer than the cycle, make positions functions of sin and cos of (2 * PI * t / LOOP) with LOOP dividing the duration, so the start equals the end.

Frame-exact setup
Draw as a pure function of t, driven by a proxy on the paused timeline.
  const ctx = canvas.getContext('2d')
  const W = 1920, H = 1080, DURATION = 16, LOOP = 8
  const blobs = [
    { x: 0.2, y: 0.3, r: 0.55, c: '#ff7a59', p: 0.0 },
    { x: 0.8, y: 0.2, r: 0.5, c: '#ffd166', p: 1.7 },
    { x: 0.5, y: 0.9, r: 0.6, c: '#ef476f', p: 3.1 },
  ]
  function draw(t) {
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#1b1020'
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'lighter'
    const a = (2 * Math.PI * t) / LOOP
    blobs.forEach((b) => {
      const cx = (b.x + 0.08 * Math.sin(a + b.p)) * W
      const cy = (b.y + 0.08 * Math.cos(a * 1 + b.p)) * H
      const rad = b.r * W * (1 + 0.05 * Math.sin(a * 2 + b.p))
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
      g.addColorStop(0, b.c + 'cc')
      g.addColorStop(1, b.c + '00')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
    })
  }
  const proxy = { t: 0 }
  tl.to(proxy, { t: DURATION, duration: DURATION, ease: 'none', onUpdate: () => draw(proxy.t) }, 0)
  draw(0)
Integer sin frequencies (1, 2) keep the loop closed.

Aurora bands
- For each band i, build a path across the width: y(x) = base + A * sin(x * k + a + i) + A2 * sin(x * k2 - a * 2). Fill with a vertical linear gradient from colour to transparent; globalCompositeOperation 'lighter'. Add ctx.filter = 'blur(40px)' once (set before drawing, reset after).

Grain
- Pre-generate a 256 px noise tile once with a seeded generator (never Math.random in draw) into an offscreen canvas and draw it with globalAlpha 0.05, shifted by an integer offset per frame (Math.floor(t * 12) % 7) for texture without flicker.

Performance
- Fill rate matters: large blurs and many full-screen gradients slow the render. Keep under 6 full-canvas passes per frame; render at 1920x1080 only.

Layout with text
- Foreground text and logo go in separate HTML clips over the canvas. Add a scrim (rgba black 0.25) if frames fail contrast.

Checks
- Frame at t=0 and t=LOOP are identical; no banding at the gradient edges (add the grain); nothing random.`,
}
