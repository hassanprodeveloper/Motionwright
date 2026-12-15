import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-audiogram',
  title: 'Audiogram: waveform video from a podcast clip',
  group: 'audio',
  useWhen:
    'Turn an audio clip (podcast, voice note, music teaser) into a shareable video with a moving waveform and captions.',
  tags: ['audiogram', 'podcast', 'waveform', 'audio', 'bars', 'youtube', 'captions', 'clip'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/youtube-video-skills',
    skill: 'audiogram',
    commit: '56115b5',
  },
  body: `Adapted from iart-ai/youtube-video-skills (MIT) audiogram; rewritten for HyperFrames and GSAP.

The one rule
- A composition cannot analyse audio. There is no Web Audio, no FFT, no network inside it. The waveform must be precomputed as data and drawn from that data on the timeline.

Getting the data
- Pass the clip as audio to video_write so it is placed in audio/ (with captions.json when the clip has times).
- Compute peaks outside the composition (for example ffmpeg astats or showwaves on the original file, or a small script that reads the samples): one peak value 0-1 per slot, 20-30 slots per second. For a 30 s clip that is 600-900 numbers.
- Write the numbers into the work folder with video_write as a json file: assets/peaks.json, shaped { "perSecond": 24, "peaks": [0.12, 0.31, ...] }. Then inline the array into index.html as a literal (the composition does not fetch files), or generate the bar heights at write time.
- If you cannot compute peaks, do not fake a "live" waveform from random numbers: use a clearly decorative pulse (bars moving to a seeded pattern) and tell the user it does not follow the sound.

Draw it
- Bars: 48-64 absolutely positioned divs in a row (width 8-12 px, rounded). Bar i at time t shows peaks[round(t * perSecond) + i - centre] so the wave scrolls past a centre playhead; or use bar i = frequency band i if you have per-band data.
- Animate with the timeline, not a loop: for each bar and each 1/12 s step, set the height with tl.set(bar, { scaleY: value }, time). 600 sets is fine. Use transform-origin centre and a min scaleY of 0.08.
- Smooth by easing: tl.to(bar, { scaleY: v, duration: 1/12, ease: "none" }, time) so the motion is continuous.
- Alternative: a single SVG polyline path whose points you precompute per step and switch with tl.set on the d attribute.

Layout (1080x1080 feed, 1080x1920 vertical, 1920x1080 wide)
- Background: brand colour or a soft gradient, not busy.
- Cover art and episode title: small square cover and show name in the top zone.
- Waveform: centre band, the hero, 30-40 percent of the height.
- Captions: one short phrase at a time in the lower third, high contrast; use the social-caption-animation recipe for the timing.
- Progress bar: thin bar at the bottom, tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: total, ease: "none" }, 0).
- 9:16: keep the bottom 18 percent and the top 12 percent clear.

Length
- Under 60 s for social. Start on the strongest sentence, not on "welcome to".
- Audio clip length equals the root data-duration; start the waveform at 0 with the sound.

Check
- Scrub a loud and a quiet moment: bars are tall and short respectively. First frame already has motion or a visible waveform. Captions do not overlap the waveform.`,
}
