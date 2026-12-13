import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'data-diagram-reveal',
  title: 'Progressive diagram reveal',
  group: 'explainer',
  useWhen:
    'A flowchart, architecture or process diagram that builds step by step: nodes, then arrows, then labels.',
  tags: [
    'diagram',
    'flowchart',
    'architecture',
    'process',
    'reveal',
    'svg',
    'connector',
    'explainer',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/explainer-video-skills',
    skill: 'diagram-animation',
    commit: '9daaea4',
  },
  body: `Adapted from iart-ai/explainer-video-skills diagram-animation (MIT); only the SVG and GSAP ideas are kept, written for HyperFrames.

Principle: progressive disclosure
Never show the whole diagram at once. Reveal in this order: nodes, then edges, then labels. Highlight the active part and dim the rest. Hold each step 0.5-1.5 s. Colour means one thing for the whole video.

Quick reference
- Node appears: scale 0.8 to 1 plus opacity, transformOrigin center, ease back.out(1.5), 0.4 s.
- Edge connects: path with pathLength="1", stroke-dasharray 1, tween strokeDashoffset 1 to 0, 0.4-0.7 s, ease power2.inOut.
- Arrowhead: a small polygon with opacity 0 that fades in at the end of the edge tween.
- Focus: active group opacity 1, others 0.35 over 0.3 s.
- Flow of data: a small circle that travels along the edge. Use gsap with the MotionPath-free method: compute points with path.getPointAtLength(f * len) in onUpdate of a proxy { f: 0 } tweened 0 to 1, linear.

Markup
  <svg viewBox="0 0 1920 1080" width="1920" height="1080">
    <g id="n1" class="node"><rect x="200" y="440" width="320" height="140" rx="20"/><text x="360" y="525">Request</text></g>
    <path id="e1" d="M520 510 H760" pathLength="1" fill="none" stroke="#222" stroke-width="6"/>
    <g id="n2" class="node">...</g>
  </svg>
Set initial states with tl.set or gsap.set at the top (opacity 0, strokeDashoffset 1) so frame 0 is clean.

Timeline
  const steps = [['n1', 'e1', 'n2'], ['e2', 'n3']]
  let t = 0.5
  steps.forEach((ids) => {
    ids.forEach((id, k) => {
      const el = document.getElementById(id)
      if (id.startsWith('e')) tl.to(el, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut' }, t + k * 0.3)
      else tl.fromTo(el, { opacity: 0, scale: 0.8, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.5)' }, t + k * 0.3)
    })
    t += 1.8
  })
With a voiceover, replace t += 1.8 by the sentence start times from captions.json so each element appears as it is named (within 0.3 s of the word).

Layout rules
- The diagram fills about 80 percent of the frame width; at most 6-7 nodes per scene. Split bigger systems into two scenes (zoom into one node).
- Node labels 1-3 words, at least 40 px at 1080p. Move detail into narration.
- Straight horizontal or vertical edges where possible; align nodes on a grid.
- One accent for the active path, neutral for the rest.

Pitfalls
- No CSS animation or transitions, only the GSAP timeline.
- Do not animate width/height of SVG rects for growth; use scaleX or scaleY with transformOrigin.
- Hold the finished diagram 1.5 s before the scene ends.`,
}
