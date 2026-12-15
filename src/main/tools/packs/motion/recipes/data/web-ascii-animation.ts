import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'web-ascii-animation',
  title: 'ASCII art animation',
  group: 'web3d',
  useWhen:
    'Retro terminal looks: animated ASCII text, shapes or image-to-ASCII with a brightness ramp.',
  tags: ['ascii', 'terminal', 'retro', 'monospace', 'text art', 'brightness ramp', 'matrix'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/web-animation-skills',
    skill: 'ascii-animation',
    commit: '4aeef54',
  },
  body: `Adapted from iart-ai/web-animation-skills ascii-animation (MIT); rewritten to draw from the paused GSAP timeline.

Core idea: a brightness ramp
Map brightness (0 to 1) to a string of characters from dark to light, for example ' .:-=+*#%@'. Each cell of a grid picks one character from a value you compute.

Cell aspect gotcha
Monospace characters are about twice as tall as wide (about 0.5-0.6). When you sample a square image or a function into a grid of cells, divide the vertical sample step by that ratio or circles turn into ovals. Use a fixed font-size and line-height (for example 18 px, line-height 18 px, a ratio of about 0.55) and compute cols = floor(W / charWidth), rows = floor(H / lineHeight). Measure charWidth once with a hidden span of 100 characters divided by 100.

Rendering
- Fastest and simplest: one <pre> whose textContent you replace each update. Use font-family a system monospace (ui-monospace, Menlo, Consolas, monospace) or a font file from assets/ via @font-face; font-variant-ligatures none; white-space pre.
- Canvas option: ctx.font and ctx.fillText per row (faster for big grids, colour per cell).

Frame-exact loop
The text for a frame is a pure function of t, driven by a proxy.
  const ramp = ' .:-=+*#%@'
  const COLS = 120, ROWS = 54
  function frame(t) {
    let out = ''
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const nx = (x / COLS - 0.5) * 2, ny = ((y / ROWS - 0.5) * 2) * 0.55
        const v = 0.5 + 0.5 * Math.sin(nx * 6 + t * 2) * Math.cos(ny * 8 - t * 1.5)
        out += ramp[Math.min(ramp.length - 1, Math.floor(v * ramp.length))]
      }
      out += String.fromCharCode(10)
    }
    pre.textContent = out
  }
  const proxy = { t: 0 }
  tl.to(proxy, { t: 10, duration: 10, ease: 'none', onUpdate: () => frame(proxy.t) }, 0)
  frame(0)
No setInterval, no Date, no Math.random (use a seeded hash of (x, y, floor(t * 12)) for glitch or rain).

Effects
- Type-on: reveal characters of a string as floor(progress * length) from a proxy; add a block cursor that blinks on floor(t * 2) % 2 (a function of t).
- Matrix rain: column heads at y = (hash(x) * ROWS + t * speed(x)) mod ROWS, tails fade through the ramp.
- Image to ASCII: draw the image from assets/ on a hidden small canvas at COLS x ROWS (after the image has loaded), read getImageData, and brightness = 0.2126 R + 0.7152 G + 0.0722 B. Animate by blending between two frames or revealing by a moving threshold.
- Pace the effect at 12 fps for a chunky look: use Math.floor(t * 12) / 12 as the time.

Look
- Dark ground with one phosphor colour (green, amber or white) fits the idea, or invert to dark ink on paper for print style. Big cells (font 18-28 px) read better than tiny ones; the video is compressed.
- Add a short text line on top as an HTML clip; keep it in the safe area.

Checks
- Frames show a full grid with no wrapping (pre width equals COLS characters); circles stay round; at least 4.5:1 contrast for any text overlay.`,
}
