import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'data-whiteboard',
  title: 'Whiteboard hand-drawn explainer',
  group: 'explainer',
  useWhen:
    'A hand-drawn look where lines and shapes draw themselves stroke by stroke, timed to narration.',
  tags: ['whiteboard', 'hand-drawn', 'draw-on', 'stroke', 'doodle', 'sketch', 'explainer'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/explainer-video-skills',
    skill: 'whiteboard-animation',
    commit: '9daaea4',
  },
  body: `Adapted from iart-ai/explainer-video-skills whiteboard-animation (MIT); written for HyperFrames and GSAP.

Core mechanic: stroke draw-on
Every drawing is SVG paths with fill none (or a fill that fades in after the outline). To draw a path, set its dash length to its own length and tween the offset to 0.

  function prep(path) {
    const len = path.getTotalLength()
    path.style.strokeDasharray = len
    path.style.strokeDashoffset = len
    return len
  }
  document.querySelectorAll('#board path.draw').forEach(prep)
  tl.to('#icon-bulb path.draw', { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut', stagger: 0.25 }, 1.0)

Compute the length when the page loads, never from a hard-coded guess. Round caps: stroke-linecap round, stroke-linejoin round, stroke-width 5-8 at 1080p, a marker-like colour (near black, plus one or two accent colours).

Reveal order: the board fills up
1. Title, underlined last (underline is a short path drawn left to right in 0.4 s).
2. Main drawing, outline first, then colour fills fading in 0.3 s.
3. Labels written as short strokes or a handwriting font (system cursive fallback, or a font file placed in the work folder and loaded with @font-face).
4. Arrows between things.
Draw time: 0.6-1.2 s per object. Pause 0.3 s between objects.

Hand follows the tip (optional)
- Put a marker or hand image from assets/ above the board. Use a proxy { f: 0 } tweened with the same duration and ease as the stroke; in onUpdate set the hand position to path.getPointAtLength(f * len) mapped to screen coordinates (use getScreenCTM when the SVG is scaled).
- Keep the hand in a clip with its own data-track-index and hide it between strokes (opacity 0).

Handwritten text
- For a lettering feel, draw text as stroke: svg text with stroke, fill none, dash trick works on text only if converted to paths. If you have no path version, reveal text with a left-to-right clip-path inset(0 100% 0 0) to inset(0 0 0 0) over 0.1 s per character.

Erase or wipe between scenes
- Wipe the board with a white rect scaling across (scaleX 0 to 1 from the left, 0.5 s, power2.in) then start the next scene; or fade the group to opacity 0 over 0.3 s.

Pacing to narration
- Start each drawing when the narrator starts the sentence; finish it before the sentence ends. Use sentence times from the audio tool.
- If a drawing is longer than the sentence, speed the stroke, not the voice.

Look
- Off-white or cream paper ground, not pure white; a faint paper texture from assets/ is fine. Marker colours from the subject.
- Draw simple icons, not detail. If the user has art, ask for SVG; trace or redraw complex shapes as a few paths.

Checklist
- Frame 0 shows an empty board; the last frame of each scene shows every object fully drawn.
- All paths use fill/stroke set, no CSS transitions, no random.`,
}
