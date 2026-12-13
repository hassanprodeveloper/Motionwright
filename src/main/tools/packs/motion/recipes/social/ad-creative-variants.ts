import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-ad-creative-variants',
  title: 'Ad creative: one template, many variants',
  group: 'batch',
  useWhen:
    'A 15-30 s paid ad where hooks, offers or aspects are tested; one template and a table produce many videos.',
  tags: [
    'ad',
    'creative',
    'variants',
    'hook',
    'a/b test',
    'batch',
    'paid social',
    'aspect ratio',
    'cta',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/ad-video-skills',
    skill: 'ad-creative-video',
    commit: 'b4375b4',
  },
  body: `Adapted from iart-ai/ad-video-skills (MIT) ad-creative-video; rewritten for GSAP.

Two rules that make variants worth running
- Change one thing per variant (usually the hook). If three things change, the test teaches nothing.
- The call to action must match the promise of the hook. A hook about saving time ends on "Save time now", not a generic "Learn more".

Ad anatomy (15-30 s)
- Hook 0-3 s: stop the scroll; name the problem or break the pattern.
- Context 3-8 s: make the problem felt.
- Payoff 8-18 s: the product as the answer, one clear benefit.
- Proof 18-25 s: one concrete number, demo or result.
- CTA last 3 s: one action, held at least 2 s.

Hook types (the field you vary most)
- Problem-first: "I did not realise how much X was costing me until..."
- Pattern interrupt: "This sounds controversial, but..."
- Curiosity gap: "Nobody talks about the one thing that..."
- Immediate benefit: "Cut your X in half in 7 days."
- Direct callout: "If you do X every morning, stop."
Write 3-5 hook lines for the user to choose from; use only claims the user can support.

Everything is data
- Put the varying fields in one object at the top of the script: hook, subhead, benefit, proof number, cta, accent colour, product image (assets/ file), aspect. The timeline reads from it and nothing else is hard-coded.
- Text blocks fit their box: set a max font size and a conservative line count; if the hook is longer than about 7 words, drop one size step. Do the fit at write time.

Table to variants (batch)
- Build one template with video_write, then run it for every row of a table with video_batch (spec 061 S4): columns are the fields above, one output per row, file names derived from the variant id (hook-a, hook-b...).
- Check the first row yourself (draft, verify) before running the whole table. Check the longest hook and the shortest.

Multi-aspect export
- 9:16 (1080x1920): Reels, Stories, TikTok. Keep top about 14 percent and bottom 20-35 percent clear, sides 6 percent.
- 4:5 (1080x1350): Meta feed. Keep the CTA out of the bottom 10 percent.
- 1:1 (1080x1080): the centre square survives every crop.
- 16:9 (1920x1080): YouTube in-stream, centre 90 percent.
- Use the layout variable (aspect) to switch the anchors; do not stretch a vertical layout.

Motion
- First text visible at 0.2 s. A visible change every 2-3 s. Entrances 0.3 s power3.out, exits 0.2 s. Same motion across all variants so only the hook differs.

Check
- Seek to 0.5 s, 5 s, the proof beat and the last frame for the shortest and the longest row: no overflow, CTA fully visible for 2 s.`,
}
