import type { Recipe } from '@shared/motion-recipes'

export const SOUNDTRACK_RECIPE: Recipe = {
  id: 'audio-code-soundtrack',
  title: 'Code-made soundtrack, cut on the beat',
  group: 'audio',
  useWhen: 'The video needs music that hits exact beats, or a track shaped to its story arc.',
  tags: ['soundtrack', 'music', 'beat', 'bpm', 'synth', 'beat-sync', 'audio', 'rhythm'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/javascript-animation-skills',
    skill: 'soundtrack',
    commit: '096fc18',
  },
  body: `Adapted from iart-ai/javascript-animation-skills (MIT) soundtrack and beat-sync ideas; rewritten for Motionwright, where the track is a JSON score (audio_soundtrack), never code.

Workflow
1. Pick the tempo from the video: total seconds = bars x beatsPerBar x 60 / bpm. 100-128 bpm for product and explainer, 128-150 for hype. Choose bars so the piece is the video length (5-180 s).
2. Plan sections in bars: intro (bars 0-1: hats, pad), build (add kick and bass, a riser in the last 2 beats), drop (all tracks), outro (pad and lead only). Use fromBar/toBar to place tracks per section.
3. Write the score. Drums are one-bar step patterns: kick "x...x...x...x...", snare "....X.......X...", hat "x.x.x.x.x.x.x.x.". Bass and pad are notes in beats (at, dur, pitch like C2). Keep every track gain 0.3-0.8; the master limiter catches peaks.
4. Queue audio_soundtrack and end the turn. The output holds soundtrack.wav and beats.json.
5. Pass the output as audio to video_write. Read beats.json and plan cuts and big motion on its beat times; downbeats get scene changes, other beats get accents.

Beat sync
- Cut times come from beats.json, in seconds. In GSAP, place the tween at the beat time on the timeline: tl.to(el, { scale: 1.08, duration: 0.15, ease: 'power2.out' }, beats[8]).
- Snap rule: a cut should be within 0.06 s of a beat. If a scene length is not a whole number of beats, change the scene length, not the tempo.
- Hits should anticipate: start a move 0.1 s before the beat so the impact lands on it.
- Check before delivering: list your cut times and compare them with beats.json; move any cut that is more than 0.06 s from the nearest beat.

Sound design
- Bass in a low-pass saw with a filter sweep (cutoff 300 to 1200) rises through the build. Pads use 2-3 detuned voices and a slow attack (0.4 s).
- A riser (noise swell) over the last 4 beats before the drop; leave one beat of silence (drop the kick) just before it.
- Echo time in beats (0.5 or 0.75) keeps repeats on the grid. Do not add echo to the kick.
- The same score gives the same file, so iterate by changing one thing at a time.`,
}
