import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'type-kinetic',
  title: 'Kinetic typography',
  group: 'typography',
  useWhen:
    'Animated headlines, split-text reveals, word-by-word title cards and beat-synced lyric or quote videos.',
  tags: [
    'kinetic typography',
    'text',
    'split text',
    'stagger',
    'title',
    'lyric',
    'headline',
    'reveal',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/kinetic-typography-skills',
    skill: 'kinetic-typography',
    commit: 'd87bc83',
  },
  body: `Adapted from iart-ai/kinetic-typography-skills kinetic-typography (MIT); the paid SplitText plugin is replaced by a hand-rolled split that works with plain GSAP.

1. Static type first
Lock line-height (1.05-1.2 display), tracking (-0.01 to -0.03em on big type), weight and alignment before any motion. Headline at least 6 percent of the canvas height; kinetic pieces often use 12-20 percent. Brand fonts via @font-face from files in the work folder, else system fonts.

2. Choose split granularity
- Line: calm, premium. Word: energetic, good for taglines and lyrics. Character: most kinetic, only for short strings (under about 20 characters).

3. Hand-rolled split (no plugin)
  function split(el, mode) {
    const text = el.textContent
    el.setAttribute('aria-label', text)
    el.textContent = ''
    const parts = mode === 'char' ? Array.from(text) : text.split(' ')
    return parts.map((p, i) => {
      const outer = document.createElement('span')
      outer.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:0.12em'
      const inner = document.createElement('span')
      inner.style.cssText = 'display:inline-block;will-change:transform'
      inner.setAttribute('aria-hidden', 'true')
      inner.textContent = p === ' ' ? String.fromCharCode(160) : p
      outer.appendChild(inner)
      el.appendChild(outer)
      if (mode !== 'char' && i < parts.length - 1) el.appendChild(document.createTextNode(' '))
      return inner
    })
  }
Run it at load, before building the timeline, so the layout is fixed. Wrapping to lines: for line reveals, write each line as its own element in the HTML.

4. Reveals (all on the one paused timeline)
- Mask rise (most robust): tl.from(parts, { yPercent: 110, duration: 0.7, ease: 'expo.out', stagger: 0.04 }, 0.2). The outer span clips.
- Blur in: tl.from(parts, { opacity: 0, filter: 'blur(12px)', duration: 0.5, stagger: 0.05 }). Keep blur at or under 12 px.
- Scale pop: from scale 0.6, opacity 0, ease back.out(2).
- Weight morph (variable font only): tween fontVariationSettings via a proxy { w: 200 } to 800 and set el.style.fontVariationSettings = "'wght' " + w in onUpdate.
- Exit: tl.to(parts, { yPercent: -110, duration: 0.35, ease: 'power2.in', stagger: 0.02 }) then next text.

5. Beat sync
- Get beat or word times from the audio tool (captions.json or the music beat list) and place every tween at an absolute time: tl.from(word, {...}, beatTimes[i]). Never guess BPM by ear.
- Lyric video: one clip per phrase, data-start = phrase start, data-duration = phrase length plus 0.2 s. Emphasise the stressed word: larger scale, accent colour, 0.1 s snap.
- Keep stagger total under the phrase length so the text is complete when it is sung.

6. Composition
- Few words on screen (3-8). Make one word the hero: 2x size or accent colour.
- Alternate direction (up, then left) across phrases for rhythm, but one easing family.
- Text over video or photo needs a scrim; contrast 4.5:1.
- Hold the finished phrase at least 0.5 s plus 0.3 s per word to be readable.

Pitfalls
- No letter-spacing tweens on long text (reflow jitter). No CSS transitions. Split once, never inside the timeline.
- Fonts must be loaded before the split measures anything; use system fonts or embed with @font-face and avoid font-display swapping surprises.`,
}
