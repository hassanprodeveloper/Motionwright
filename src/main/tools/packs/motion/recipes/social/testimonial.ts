import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-testimonial',
  title: 'Animated testimonial quote clips',
  group: 'social',
  useWhen:
    'Turn customer quotes into short clips with staggered line reveals, a highlighted phrase, star rating and author.',
  tags: ['testimonial', 'quote', 'review', 'stars', 'social proof', 'customer', 'reveal', 'batch'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/ad-video-skills',
    skill: 'testimonial-video',
    commit: 'b4375b4',
  },
  body: `Adapted from iart-ai/ad-video-skills (MIT) testimonial-video; rewritten for GSAP.

Trust before motion
- Use real quotes the user gives you, verbatim, with the real name and role. Never invent a testimonial, a rating or a company. Ask for permission to use a name if it is unclear.
- Motion serves legibility: the viewer must be able to read the whole quote at 3 words per second plus 1 s.

Anatomy of a quote card (6-10 s)
- Quote mark motif, frame 0: a large quote glyph (SVG or a font quote character, in the accent colour at 15-30 percent opacity) scales and fades in first.
- Quote body: revealed line by line, 0.2-0.3 s apart.
- Emphasis phrase: the one phrase that sells, highlighted after its line has settled.
- Star rating: fills left to right after the quote.
- Author block: avatar (or initials circle), name, role and company, slides up last.

Staggered line reveal
- Split the quote into lines at write time (about 28-34 characters per line on portrait, 45 on landscape); each line is its own div with overflow hidden around an inner span.
  tl.fromTo(".qline span", { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: "power3.out", stagger: 0.22 }, 0.5)
- Total reveal time stays under 1.5 s; the rest of the card is reading time.

Emphasis on the key phrase
- Wrap the phrase in a span. After its line is in, animate a highlighter: a background-size from 0% to 100% on a gradient behind the span (0.4 s, power2.out), or a colour change to the accent. Do not shake or flicker it.

Stars
- Five SVG stars. For a score like 4.5: full stars fill one by one (0.1 s stagger, scale 0.5 to 1 with a colour change); the half star fills with a clip-path inset on its inner shape. Use the real score.

Author block
- Slides up 30 px and fades in at about 70 percent of the card time. Avatar from assets/ (the user's file) or a coloured circle with initials.

Layout
- Portrait 1080x1920: the quote in the centre 80 percent width, 56-72 px, the author in the lower third above the bottom 18 percent. Landscape: the quote left of centre, the author under it.
- Calm background, one accent, high contrast; text 4.5:1.

One video per quote
- Put all quotes in a data array with name, role, company, rating. For a set, build one card template and run it as a batch (video_batch, spec 061 S4), or play 3-5 cards one after another in a single composition with 0.4 s crossfades and a final CTA card.

Check
- Seek to the end of the reveal and 1 s before the end of the clip: all text readable, no line cut off, stars final, author fully in.`,
}
