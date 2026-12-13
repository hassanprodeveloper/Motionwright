import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-lower-third',
  title: 'Branded lower thirds (name and role)',
  group: 'overlay',
  useWhen:
    'A name or role title that slides over footage, in or out, styled to the brand and repeatable for a list.',
  tags: ['lower third', 'name', 'title', 'overlay', 'speaker', 'broadcast', 'caption', 'interview'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/lower-thirds-skills',
    skill: 'lower-thirds',
    commit: '58d3623',
  },
  body: `Adapted from iart-ai/tiktok-video-skills lower-thirds and iart-ai/lower-thirds-skills (both MIT) lower-thirds; rewritten for GSAP.

Anatomy
- Name: largest, heaviest, tight tracking.
- Role or title: 45-60 percent of the name size, lighter weight, often the accent colour.
- Bar or panel: solid, or 70-85 percent opacity, so it reads over any picture. An accent rule ties it to the brand.
Three rules: one idea per card (name plus one line), never more than two lines of text, and the panel must be darker or lighter than the footage behind it by a clear margin (4.5:1 text contrast).

Timing
- Enter 0.4-0.6 s, staggered: bar, then name, then role (0.08 s apart).
- Hold 3-5 s (about 3 words per second plus 1 s of reading time; longer lines hold longer).
- Exit 0.27-0.4 s, faster than the enter, in reverse order or all together.

Reveals
- Slide plus fade (default): x from -40 to 0 with opacity, power3.out.
- Wipe bar: bar scaleX 0 to 1 with transform-origin left, text fades in behind it.
- Mask reveal (premium): the text sits in an overflow-hidden box and moves up from yPercent 100.

GSAP sketch
  tl.set(".lt", { opacity: 0 }, 0)
  tl.fromTo(".lt-bar", { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.45, ease: "power3.out" }, 2.0)
  tl.fromTo(".lt-name", { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: "power3.out" }, 2.12)
  tl.fromTo(".lt-role", { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.35, ease: "power3.out" }, 2.22)
  tl.to(".lt", { opacity: 0, x: -30, duration: 0.3, ease: "power2.in" }, 6.0)
Make the whole card one clip with data-start 2 and data-duration 4.3 so it is removed after the exit.

Safe areas
- 16:9: left edge at 5 percent margin, baseline 80-85 percent down; stay out of the outer 5 percent.
- 9:16: lift the band up; keep the bottom 18 percent and top 12 percent clear.
- 1:1: lower band, centre-left, outer 5 percent clear.

Many cards from a list
- Write the cards from an array (name, role, start second) at write time: one clip per entry with the same markup and a shared class, positioned with the same timeline function so every card has identical motion.
- Pull colours and fonts from the brand kit, not fresh choices.

Transparent output
- Lower thirds are usually laid over other footage. Transparent output will come with video_render_final alpha (spec 061 S5). Until it is available, render on a solid chroma colour (pure green 00FF00 or a colour not used in the card) as the background, and tell the user it must be keyed out in their editor.
- Keep the card away from chroma-coloured edges: no green in the card, no soft shadows that would carry a halo.

Check
- Scrub the enter, a mid-hold frame and the exit: nothing clips outside its mask, the role never overlaps the name, the card is gone after the last frame.`,
}
