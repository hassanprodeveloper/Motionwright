import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-short-form',
  title: 'Short-form vertical video (hook, retention, loop)',
  group: 'social',
  useWhen: 'A Reel, TikTok or Short: 7-60 s, 9:16, built to hold attention from the first second.',
  tags: ['tiktok', 'reels', 'shorts', 'hook', 'retention', 'loop', '9:16', 'vertical', 'safe area'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/tiktok-video-skills',
    skill: 'short-form-video',
    commit: '51e1a78',
  },
  body: `Adapted from iart-ai/tiktok-video-skills (MIT) short-form-video; rewritten for HyperFrames and GSAP.

Idea
- One idea per video. If you cannot say the takeaway in one sentence, split it into two videos.
- Open a question in the first 3 s and answer it last. Never answer early, never bury the answer under setup.
- No dead air: every beat either moves the idea forward or resets attention.

Arc for a 20 s short
- Hook 0-1 s: one strong frame and one line that opens the question. No logo intro, no "hey guys".
- Setup 1-4 s: why keep watching (promise, stakes, or the gap).
- Body 4-17 s: value in beats, one idea per beat, a visible change every 2-3 s.
- Payoff or loop 17-20 s: close the question, or feed the last frame back into the first.

Hook shapes
- Open loop: "The reason your X keeps failing..." (answer comes later).
- Direct promise: "3 ways to ___ in 30 seconds".
- Pattern interrupt: a snap zoom or whip cut on frame 1.
- Negation: "Stop doing ___".
First text must be on screen by 0.2 s and readable in 1 s. Start the first tween at time 0, not after a fade-in from black.

Pattern interrupts
- Reset attention every 2-4 s: a cut, a scale punch (scale 1.0 to 1.08 in 0.15 s), a colour flip, a new text block, a zoom.
- Cut rhythm 0.8-2.5 s per shot for energetic topics, 2-4 s for calm ones. Vary it; a metronome rhythm is boring.
- Overlap cuts by 0.1-0.2 s so there is never an empty frame.

Loop
- Make the last 0.5 s visually match the first frame (same background, same text position) and end the line mid-thought so the replay completes it.
- Total length slightly under a round number (14.5 s, not 15 s) so the loop is seamless in players.

9:16 safe areas (1080x1920)
- Universal safe box: centre 900x1400. Keep top 120 px, right 120 px and bottom 320 px clear of text and logos: platform buttons, caption and audio bar sit there.
- Captions go in the lower middle, about 62-70 percent down, never in the bottom 320 px.

Build pattern
- Root 1080x1920. One clip per beat with data-start / data-duration / data-track-index; background clips on track 0, text on track 1.
- Text: bold sans, 64-96 px, 2-4 px dark stroke or shadow, high contrast.
- With a voiceover, make cuts land on sentence starts using the sentence times from the audio tool; add captions with the social-caption-animation recipe.

GSAP sketch
  tl.set(".hook", { opacity: 0, y: 30 }, 0)
  tl.to(".hook", { opacity: 1, y: 0, duration: 0.25, ease: "power3.out" }, 0)
  tl.fromTo(".shot2", { scale: 1.12 }, { scale: 1, duration: 0.3, ease: "power2.out" }, 3.0)
  tl.to(".shot2", { scale: 1.06, duration: 2.5, ease: "none" }, 3.3)

Check
- Scrub frames 0, 0.5 s and 1 s: the hook is visible and legible in all three. Last frame matches first if looping. Nothing important inside the unsafe margins.`,
}
