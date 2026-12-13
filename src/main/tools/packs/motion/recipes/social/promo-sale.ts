import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-promo-sale',
  title: 'Sale promo spot (discount, price, code, CTA)',
  group: 'social',
  useWhen:
    'A 8-15 s sale or offer video with a big discount, was-now price, promo code and shop-now call to action.',
  tags: [
    'promo',
    'sale',
    'discount',
    'price',
    'coupon',
    'black friday',
    'ecommerce',
    'cta',
    'offer',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/ecommerce-video-skills',
    skill: 'promo-video',
    commit: '18bdc66',
  },
  body: `Adapted from iart-ai/ecommerce-video-skills (MIT) promo-video; rewritten for GSAP.

Arc (10 s example, 1080x1920 or 1080x1350)
- 0-1.5 s Hook: brand plus occasion ("BLACK FRIDAY") snaps in.
- 1.5-4 s Discount reveal: the big number lands ("40% OFF"), the largest thing on screen.
- 4-7 s Was-now: old price struck through, new price counts down to the final value. The product shot sits under the price, 4-8 s.
- 7-9 s Code and urgency: promo code on a pill, deadline line, held still.
- 9-10 s CTA: "SHOP NOW" plus the URL, clean hold of at least 1.5 s.

Two rules
- Honest numbers only: use the prices and dates the user gives you. Do not invent a deadline or a stock count.
- One hero per beat. Do not show discount, price, code and CTA together before the last beat.

Signature move: was to now
  tl.fromTo(".was", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 4.0)
  tl.fromTo(".strike", { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.3, ease: "power3.out" }, 4.4)
  tl.to(".was", { opacity: 0.45, duration: 0.2 }, 4.7)
  const price = { v: 0 }
  tl.to(price, { v: 79, duration: 1.0, ease: "power3.out", onUpdate: () => { el.textContent = "$" + Math.round(price.v) } }, 4.8)
- The count-up must be seeded from the timeline (a tween on an object), not from a timer. onUpdate rewrites the text on every seek, so it is frame-exact. End exactly on the real price.

Discount reveal
- Scale 1.4 to 1 with back.out(1.4) and a short shake (x +-6 px, 3 steps in 0.15 s). Colour: one loud accent (red or yellow) on a dark or very light ground; text contrast 4.5:1.

Promo code
- A dashed-border pill, monospace letters, the code typed in letter by letter (stagger 0.05 s) and a small "tap to copy"-style label is fine, but no fake UI claims. Hold it at least 1.5 s so it can be read and remembered.

Urgency
- Use the real end date: "Ends Sunday". A countdown from the social-countdown recipe works if there is a real deadline.

Motion language
- Energetic, not chaotic: 0.25-0.4 s power3.out entrances, 0.2 s exits, alternating directions at most. One motion style (slide-pops, for example) for every element.

Many products from one template
- Keep text and prices in a data array; generate the clips from it. For a catalogue, run it as a batch with video_batch (spec 061 S4): same template, one row per product (name, was, now, code, image).

Check
- Scrub 4.4, 5.5 and 9.2 s: strike line complete, price final on its last frame, code readable, CTA inside the safe area. Prices match the brief character for character.`,
}
