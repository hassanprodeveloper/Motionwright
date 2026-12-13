import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'data-chart-animation',
  title: 'Animated charts and bar chart race',
  group: 'data',
  useWhen:
    'Numbers as a moving chart: bar chart race, growing line, count-up stats, ranking over time.',
  tags: [
    'chart',
    'bar chart race',
    'line chart',
    'data',
    'counter',
    'ranking',
    'csv',
    'statistics',
  ],
  libs: ['d3'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/data-animation-skills',
    skill: 'chart-animation',
    commit: '49b0d47',
  },
  body: `Adapted from iart-ai/data-animation-skills chart-animation (MIT); rewritten for HyperFrames and GSAP.

Libraries
- libs ["d3"] in video_write places it as a classic script at libs/d3.js (global window.d3). Add <script src="libs/d3.js"></script> before your code.
- Use d3 only for maths: d3.scaleLinear, d3.scaleBand, d3.line, d3.format. Draw everything into one <svg> with plain DOM. No d3.transition, no d3.timer, no d3.csv (these need a clock or network).

Rule 1: the value is what moves
Put the data in a JS array in the file (keyframes: one row per year or step). Tween a proxy object with GSAP; read the proxy in onUpdate and rewrite the DOM. Every frame then shows exact numbers, no matter how the renderer seeks.

  const keys = [{ t: 0, a: 12, b: 30, c: 8 }, { t: 1, a: 40, b: 33, c: 25 }, { t: 2, a: 90, b: 41, c: 60 }]
  const state = { step: 0 }
  const x = d3.scaleLinear().domain([0, 100]).range([0, 1300])
  function draw(step) {
    const i = Math.min(Math.floor(step), keys.length - 2)
    const f = step - i
    const rows = ['a', 'b', 'c'].map((k) => ({ k, v: keys[i][k] + (keys[i + 1][k] - keys[i][k]) * f }))
    rows.sort((p, q) => q.v - p.v)
    rows.forEach((r, rank) => {
      const g = document.getElementById('bar-' + r.k)
      g.setAttribute('transform', 'translate(0,' + rank * 90 + ')')
      g.querySelector('rect').setAttribute('width', x(r.v))
      g.querySelector('text.val').textContent = d3.format(',.0f')(r.v)
    })
  }
  tl.to(state, { step: keys.length - 1, duration: 8, ease: 'none', onUpdate: () => draw(state.step) }, 0)
  draw(0)

Because rank is recomputed from interpolated values, bars slide past each other smoothly with no extra code. Smooth the vertical position too: use fractional rank (interpolate between the rank at step i and i+1) if jumps look abrupt.

Line draw
- Build the path string once with d3.line()(points) and set it on a <path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1">.
- tl.to(path, { strokeDashoffset: 0, duration: 3, ease: 'power1.inOut' }). Move a dot along the end with the same proxy: find the point at the drawn fraction with path.getPointAtLength(f * path.getTotalLength()).

Count-up
- Proxy { n: 0 } tweened to the final value with ease 'power2.out'; onUpdate writes d3.format(',.0f')(proxy.n). Always set the final text exactly at the end (draw(1)) so rounding cannot leave 99,998.

Pacing
- Bar race: 6-10 s for 10-20 steps; hold the last step 1.5 s so the winner is readable. Label the current step (year) big in a corner, as a number that changes, not a chrome bar.
- Show at most 8-10 bars; the rest are noise. Fix the x-axis max (or ease it) so the bars do not rescale every frame.
- Sort labels to the left, value labels at the bar end; tabular numbers (font-variant-numeric: tabular-nums) so digits do not jitter.
- Colour by category or highlight one series; one accent, others grey. Text 4.5:1 contrast and inside the safe area.

Checks before render
- Verify frames at 0, 25, 50, 75 and 100 percent: every label shows the number from the data, bars never overlap, nothing leaves the canvas.
- The timeline contains no repeat:-1 and no random; data comes only from the file.`,
}
