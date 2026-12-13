import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-beat-sync',
  title: 'Beat-synced cuts, transitions, speed ramps',
  group: 'craft',
  useWhen:
    'Cutting scenes to music tempo, planning transitions and speed ramps on a GSAP timeline.',
  tags: ['beat', 'bpm', 'cuts', 'rhythm', 'transition', 'speed-ramp', 'music', 'editing'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/motion-design-skills',
    skill: 'beat-sync-editing',
    commit: '1af5229',
  },
  body: `Adapted from iart-ai/motion-design-skills (MIT) beat-sync-editing; rewritten for HyperFrames and GSAP.

1. Get the tempo
- Generated music (audio_music) is by mood: calm about 70-85 BPM, upbeat about 120-128, dramatic about 90-110. Treat these as starting guesses. If the user gives a BPM or a track, use theirs. If you cannot confirm the tempo, ask once (studio_ask_questions) or keep cuts on whole seconds and tell the user the cuts are not beat-locked.
- Beat length in seconds: beat = 60 / BPM. At 120 BPM a beat is 0.5 s; a 4-beat bar is 2 s.
- Snap to the video frame so cuts are frame-exact: snap = (t) => Math.round(t * fps) / fps (fps from the target, normally 30).

2. Build a beat grid in the timeline
  const bpm = 120, fps = 30, beat = 60 / bpm, offset = 0.0 // seconds before the first beat
  const at = (beatNo) => Math.round((offset + beatNo * beat) * fps) / fps
Place every scene start on at(n) where n is a multiple of 4 (one bar), 8 or 16. Write data-start on each clip with the same numbers, so the clip layout and the timeline agree.

3. Cut on phrases, not every beat
- Premium or calm: cut every 8-16 beats, long holds, dissolves.
- Corporate: every 8 beats, hard cuts.
- Playful: every 4 beats, syncopated accents on beat 3.
- Energetic: 1-2 beats near the climax, hard snaps.
Put the biggest visual moment on the drop (usually the first beat of a phrase). Hold after it for at least one beat.

4. Accents on the beat
Small hits (a scale pop, a text slam) land on single beats inside a scene:
  tl.fromTo(".hit", { scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1, duration: beat * 0.5, ease: "expo.out" }, at(5))
Enter slightly before the beat so the settle lands on it: start at at(n) - 0.05.

5. Transitions
- Hard cut: default. Cut on action (mid-motion), keep direction and speed matching across the cut.
- Overlap transitions by 0.2-0.4 s; the incoming scene starts before the outgoing ends. Never leave an empty frame.
- Match cut: same shape, position or direction in both scenes, so the eye does not reset.
- Whip: outgoing scene moves x by -120 percent with ease power4.in over 0.2 s while a blur-free streak (stretched scaleX) hides the change; incoming settles with power4.out.
- Choose one family for the piece (see craft-art-direction).

6. Speed ramps in GSAP
A ramp is an eased change of how fast time runs through a scene. Animate a local clock and drive the scene from it:
  const clock = { t: 0 }
  tl.to(clock, { t: 3, duration: 2, ease: "power3.in", onUpdate: () => scene.progress(clock.t / 3) }, at(8))
where scene is a paused child gsap.timeline() of 3 s length. Slow into the hit, snap back after it. Land the slowest frame on the beat. Video clips cannot be retimed this way; for footage, trim and cut instead.

7. Structure of the whole edit
Establish (bars 1-2), develop (bars 3-6), climax (bars 7-8, shortest shots), resolve (hold the CTA 2 s or more). Align the ending: the last hit lands on a beat and the music length equals the composition duration.

Checks
- Print the beat times used and confirm each is a multiple of 1/fps.
- Scrub the frame before, on and after each hit: the settle must land on the beat frame.`,
}
