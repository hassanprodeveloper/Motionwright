import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-launch-video',
  title: 'Beat-cut hype launch film',
  group: 'social',
  useWhen:
    'A 20-40 s product or feature launch film with a beat-synced reveal, kinetic feature montage and end card.',
  tags: [
    'launch',
    'hype',
    'teaser',
    'reveal',
    'beat',
    'montage',
    'kinetic',
    'product',
    'announcement',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/ad-video-skills',
    skill: 'launch-video',
    commit: 'b4375b4',
  },
  body: `Adapted from iart-ai/ad-video-skills (MIT) launch-video; rewritten for GSAP.

Arc for 30 s
- Hook 0-3 s: one striking frame or move that stops the scroll.
- Tease 3-9 s: hint the product, build curiosity, cuts on the beat.
- Reveal 9-13 s: the product or logo lands on the music drop.
- Feature montage 13-25 s: fast, kinetic, one benefit per shot.
- End card 25-30 s: logo, tagline, call to action, a clean hold of at least 2 s.

Two rules
- Everything lands on the beat. If there is music, get the beat times (BPM, or a list of seconds) from the user or the audio output and snap every cut, reveal and hit to them. Without music, use a steady 0.5 s grid.
- One benefit per shot. Do not show two features at once; the montage is a rhythm of single ideas.

Beat grid
- Compute beat times in the script: const beat = 60 / bpm; times = n * beat. Round to the frame grid (1/30 s). Use these as the position argument of every tween.

Reveal on the drop
  tl.fromTo(".screen", { scale: 1.1, filter: "blur(18px)" }, { scale: 1, filter: "blur(0px)", duration: 0.6, ease: "power4.out" }, drop - 0.3)
  tl.fromTo(".flash", { opacity: 0 }, { opacity: 0.8, duration: 0.04 }, drop)
  tl.to(".flash", { opacity: 0, duration: 0.25 }, drop + 0.04)
  tl.fromTo(".logo", { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.8)" }, drop)
- Build up before the drop: a rising tension (camera slowly zooms 1.0 to 1.06, lines converge, text flickers), and a 0.1-0.3 s moment of near-stillness right before the hit.

Kinetic feature montage
- Each shot 0.5-1.5 s: big word or phrase (one to three words), the visual, a hard cut on the beat. Alternate directions (left, right, up), never the same move twice in a row.
- Scale punches on emphasis: scale 1.0 to 1.12 in 0.1 s, back to 1 in 0.2 s.
- Number or stat shots count up with a tween on an object and onUpdate, not a timer.

End card
- Logo large, tagline below, one CTA ("Available now" with the real date or URL given by the user). Clean ground, no motion except a slow 3 percent scale drift. Hold 2 s or more.

Multi-aspect
- 16:9: key content within the centre 90 percent.
- 9:16: text inside the centre 80 percent of the height, avoid the top 12 percent and bottom 18 percent.
- 1:1: the centre square of the 16:9 frame.
- Make layout constants per aspect; do not stretch.

Check
- Seek to each drop and the frame before: the hit is on the same frame as the beat. Last frame: end card readable, nothing moving fast.`,
}
