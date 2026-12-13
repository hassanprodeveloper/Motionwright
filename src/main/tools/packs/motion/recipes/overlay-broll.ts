import type { Recipe } from '@shared/motion-recipes'

export const BROLL_RECIPE: Recipe = {
  id: 'overlay-talking-head-broll',
  title: 'B-roll graphics over a talking head',
  group: 'overlay',
  useWhen:
    'The user uploaded a recording of someone talking and wants motion graphics laid over it, keeping the sound.',
  tags: [
    'b-roll',
    'broll',
    'talking head',
    'footage',
    'overlay',
    'cutaway',
    'recording',
    'transcript',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/b-roll-skills',
    skill: 'talking-head-b-roll',
    commit: 'bcd5674',
  },
  body: `Adapted from iart-ai/b-roll-skills (MIT) talking-head-b-roll; rewritten for HyperFrames and our tools. The recording is never cut, moved or scaled: everything you make is a layer above it, and its own sound is kept.

Workflow
1. video_transcribe the upload (source = the video element or output). It runs the offline speech module and returns every line with start and end seconds; its audio output also holds per-word times (timings.json). If the speech module is missing, say so and ask the user to install it; do not guess the words. (audio_use_recording only takes voice recordings; for an uploaded video use video_transcribe.)
2. Read every line before deciding. A misheard figure: keep it off screen and say so at delivery.
3. Plan line by line, one sentence of reason each, and show the plan table (time, what is said, treatment, what is on screen).
4. video_write the graphics as a normal composition (same canvas as the footage, duration = footage length, time t of the composition = time t of the footage) and video_render_draft, then video_verify, then video_render_final.
5. video_broll with source, overlay (the final render handle) and the placements. Check the result with video_verify and show the user.

Three treatments
- Speaker: nothing over the person. The opening line, a personal opinion, an emotional beat, the call to action, the closing line.
- Overlay (mode overlay): the speaker stays visible; a card in a corner holds one keyword, a number counting up, an icon or a short list. One idea at a time. Default is a 40% width card bottom-right; pass position top-left, top-right, bottom-left, center. Pass position full only when the graphics video has real transparency.
- Cutaway (mode cutaway): an opaque full-frame scene hides the speaker while the voice carries on. For numbers and comparisons, steps of a process, how something works, three or more parts.
Draw the cutaway scenes opaque over the full frame; leave the rest of the composition empty (a solid background) because only the placement windows are shown.

Timing rules (the tool enforces the first four; you plan for all)
- A graphic starts 0.2 s before the word it shows, so the eye is ready when the word is heard: placement start = word start - 0.2.
- Hold each graphic at least 1.5 s; text 3 words per second plus 1 s.
- Placements never overlap; a gap under 0.4 s between two is closed (a sliver of speaker reads as a flicker).
- Sentence ends are where the speaker really pauses: change treatment at line boundaries, reveal overlays at the words they illustrate.
- Open on the speaker for at least 1 s and close on the speaker; no stretch of speaker alone longer than about 8 s; a cutaway runs 3-8 s, then return to the person. Fewer, clearer treatments beat a change every line.
- Numbers readable on their word: land the final value at the word start, prepare structure (axes, card) earlier. Never reveal a punchline or answer before it is said.

Content rules
- On-screen text uses words the speaker says, or numbers and names from the transcript or the user's materials. Never invent figures, claims or quotes. An overlay is a few key words, not the sentence. No captions unless asked.
- Light surfaces by default; dark only when the brand kit or the subject asks. Apply the brand kit with brand_apply as for any video.
- Keep overlay cards out of the speaker's face: corners and the top or bottom third, text inside the safe area.

Delivery
Say which treatments you chose, the warnings video_broll returned (dropped or extended graphics, long cutaways), and that the original sound is untouched. The graphics render must be as long as the footage; if the footage is longer than the target limit, build the graphics as segments and join them (video_join) before video_broll.`,
}
