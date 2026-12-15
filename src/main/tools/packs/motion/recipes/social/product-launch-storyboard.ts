import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-product-launch-storyboard',
  title: 'Product launch storyboard (22 s with cutdowns)',
  group: 'social',
  useWhen:
    'A product launch with a clear before, reveal, three benefits, transformation and CTA, in 16:9, 1:1 and 9:16.',
  tags: [
    'product launch',
    'storyboard',
    'benefits',
    'before after',
    'cta',
    'cutdown',
    'multi-aspect',
    'launch',
  ],
  libs: [],
  source: { kind: 'original' },
  body: `A timed storyboard for a 22 s product launch in 16:9 (1920x1080), with 1:1 (1080x1080) and 9:16 (1080x1920) cutdowns.

One motion language per video
- Pick one at the start and use it for every element: soft slides (power3.out, 0.5 s, 40 px travel), snappy pops (back.out(1.6), 0.3 s), or smooth zooms (sine.inOut, 0.8 s). Do not mix. Exits are 0.25 s, power2.in.
- One accent colour, one font family for the headline plus the body, brand kit values if present.

Storyboard (seconds)
- 0-2 Before: the problem state. A cluttered, grey, slightly desaturated frame with one line naming the pain ("Still doing this by hand?"). Text visible at 0.2 s. A slow 3 percent drift keeps it alive.
- 2-6 Product reveal: the grey clears (wipe or scale-through), the product (the user's image or logo from assets/) enters centre with the product name and one-line promise. Hold the name 1.5 s.
- 6-12 Three benefits, 2 s each: one benefit per beat, icon or number on the left, a 3-5 word headline, one supporting line at most. Each beat swaps the previous one with the same motion. A small 1-2-3 progress dot row.
- 12-18 Transformation: the before elements return in their new state (colour, order, speed): the same layout as 0-2, now bright and tidy, with a measurable claim the user supplied ("Hours to minutes"). The visual rhyme with the opening makes the payoff.
- 18-22 CTA: product name, one action ("Start free", a date or URL given by the user), logo. Clean hold at least 2 s.

Use only claims, numbers and names the user gives you; ask if any are missing.

Layout by aspect
- 16:9: content in the centre 90 percent; text blocks left, product right for benefits.
- 1:1: stack text under the product; the same timings; keep the outer 5 percent clear.
- 9:16: stack vertically, product upper-middle, text lower-middle; keep the top 12 percent and bottom 18-20 percent clear; headline 72+ px.
- Build one script with an aspect constant (W, H, layout) and one timeline function that reads positions from it; the beats and times stay identical across the three cutdowns. Write three work folders (same name plus -16x9, -1x1, -9x16) from the same data.

  const L = { w: 1080, h: 1920, product: { x: 540, y: 760 }, text: { x: 540, y: 1280 } }
  tl.from(".product", { y: 60, opacity: 0, duration: 0.5, ease: "power3.out" }, 2.2)
  benefits.forEach((b, i) => tl.from(".benefit-" + i, { x: 40, opacity: 0, duration: 0.5, ease: "power3.out" }, 6 + i * 2))
  benefits.forEach((b, i) => tl.to(".benefit-" + i, { opacity: 0, x: -30, duration: 0.25, ease: "power2.in" }, 7.75 + i * 2))

With sound
- A voiceover (audio tool) reads one line per beat; set the beat times from the sentence times. Music if the user gives a track: cut at the beat nearest each storyboard time (within 0.2 s).

Check
- Frames at 1, 4, 9, 15 and 21 s in all three aspects: text readable, the product visible, nothing inside unsafe margins; the transformation frame mirrors the before frame.`,
}
