import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'explainer-video',
  title: 'Narrated explainer video',
  group: 'explainer',
  useWhen: 'A 30-90 s narrated explainer: script, storyboard, scenes timed to a voiceover.',
  tags: ['explainer', 'narrated', 'voiceover', 'script', 'storyboard', 'scenes', 'how it works'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/explainer-video-skills',
    skill: 'explainer-video',
    commit: '9daaea4',
  },
  body: `Adapted from iart-ai/explainer-video-skills (MIT) explainer-video; engine code rewritten for HyperFrames.

Workflow
1. One sentence promise: "After this, the viewer knows X." Cut anything that does not serve it.
2. Script at about 150 words per minute. One idea per sentence, 12-18 words, spoken style. Ask the user to approve the script.
3. audio_voiceover for the full script and read the sentence times it returns. Build every scene to those times, never to guessed lengths.
4. Storyboard as a list: scene id, sentence, the one visual, the transition in. Show it with studio_show_plan.
5. video_write one composition: one scene group per sentence or pair; scenes overlap by 0.2-0.4 s.
6. Draft, verify, review, final.

Scene craft
- Structure: hook (problem, 5-8 s) → idea (the simple model) → 3 steps or facts → proof or example → one call to action held 2+ s.
- Each scene: one focal visual (icon, diagram, number, UI card) and at most 8 words on screen. The voice carries the rest.
- Show the thing the narrator names within 0.3 s of the word. Use captions.json word times to place text or highlights exactly.
- Build diagrams by progressive reveal: draw the first box, then arrows, then labels, each on its own sentence.
- Keep one visual system: one accent colour, one icon style, one motion curve (power3.out in, power2.in out).
- Background music, if any, under the voice at about 12 percent loudness (audio_music then mix); no music for dense explanations.

Pitfalls
- Text that appears before it is spoken spoils the line; text that lags makes it feel late. Match to the word times.
- Do not fill silences with motion; a 0.5 s rest between sections is fine.
- Long videos: use segments (see video skill) and video_join.`,
}
