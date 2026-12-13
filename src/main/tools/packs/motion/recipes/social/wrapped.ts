import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-wrapped',
  title: 'Wrapped-style recap from a data table',
  group: 'batch',
  useWhen:
    'A year-in-review or recap video per person or account: big numbers, top lists, a persona and a share card.',
  tags: [
    'wrapped',
    'recap',
    'year in review',
    'stats',
    'big number',
    'top five',
    'personalised',
    'batch',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/explainer-video-skills',
    skill: 'wrapped-video',
    commit: '9daaea4',
  },
  body: `Adapted from iart-ai/explainer-video-skills (MIT) wrapped-video; rewritten for GSAP.

Two non-negotiables
- Every number comes from the data table the user supplies. Never invent stats, rankings or percentiles. If a field is missing, drop that scene.
- It is personal: use the person's name and their own numbers in the first scene and the last.

Scene grammar
- Intro "Your 2026, wrapped": brand the moment, set the palette. Data: name, year.
- Big-number reveal: one hero stat that counts up. Data: number, unit, label.
- Top-X list: ranks 1 to 5 staggered in, with the top item largest. Data: array of rank, label, value.
- Superlative or persona: "You are in the top 1 percent", or an archetype name computed from the data (decide the rule with the user).
- Comparison: "more than 92 percent of listeners", from a supplied percentile or ratio.
- Time pattern: "your busiest month was March", from a series or a peak.
- Outro and share card: logo, handle and call to action, held still.

Story arc (30-45 s, 9:16)
- Build-up: promise it is theirs. Escalating reveals: stats that rise in stakes. The big number: the hero stat, largest, held longest. Personalised superlative: who they are, not only what they did. Share card: a still poster worth posting.
- Order scenes so the biggest number comes second to last. One scene 3-5 s, 6-9 scenes.

Data to video
- A row is one person: { name, year, total, topItems[5], persona, percentile, peakMonth, ... }. Generate scenes from the row in a loop at write time; skip scenes with missing data. Colours per row optional (a hue index from the row).
- Count-up (frame-exact): a tween on an object with onUpdate setting textContent, rounded, formatted with toLocaleString("en-US") (set the locale explicitly), ending on the exact value.

  const n = { v: 0 }
  tl.to(n, { v: row.total, duration: 1.4, ease: "power3.out", onUpdate: () => { big.textContent = Math.round(n.v).toLocaleString("en-US") } }, t)

Top list
  tl.fromTo(".row", { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out", stagger: 0.18 }, t)
- Reveal from rank 5 up to rank 1 for suspense; the winner scales 1.0 to 1.1 and gets the accent colour.

Designed for the pause
- Viewers pause to screenshot. Give every scene one still moment of at least 1 s with nothing moving, and the whole thing readable at a glance. Keep the bottom 18 percent and top 12 percent clear.
- Bold type: hero numbers 200-320 px, a contrasting accent on a deep ground, one font family plus one display face at most.

Batch
- One template and one row per person: run with video_batch (spec 061 S4); the file name uses the id column. Check the row with the longest name and the row with the biggest number first.

Check
- Seek to the end of every count-up: the exact data value shows. Names do not overflow. The share card holds still for 2 s.`,
}
