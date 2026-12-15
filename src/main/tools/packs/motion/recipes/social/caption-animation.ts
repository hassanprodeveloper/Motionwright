import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-caption-animation',
  title: 'Word-timed karaoke captions',
  group: 'audio',
  useWhen:
    'Captions or subtitles that pop in word by word and highlight the spoken word over a voiceover.',
  tags: ['captions', 'subtitles', 'karaoke', 'word', 'highlight', 'voiceover', 'tiktok', 'audio'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/tiktok-video-skills',
    skill: 'caption-animation',
    commit: '51e1a78',
  },
  body: `Adapted from iart-ai/tiktok-video-skills (MIT) caption-animation; rewritten for HyperFrames and GSAP.

Where the words come from
- Call video_write with the voiceover as audio. It places audio/<file> and audio/captions.json in the work folder.
- captions.json is an array of cues: [{ "start": 0.4, "end": 2.1, "lines": ["First line", "second line"] }]. Times are seconds, each cue has one or two lines, at most 32 characters per line (24 on portrait targets), 0.8-3.5 s long.
- Cues carry line times, not word times. For a karaoke effect, split each cue into words and spread their start times across the cue in proportion to word length (characters plus 1). That is close enough for short cues and needs no extra data.
- Do not retime cues; style them. If the audio has no times at all, captions cannot be built: tell the user.

Build the clips from the data at write time
- Read captions.json yourself (or the cue list the audio tool returned) and generate one clip per cue in index.html: class="clip" data-start="cue.start" data-duration="cue.end - cue.start" data-track-index="5". Each clip holds one span per word.
- Do not load captions.json with fetch or XHR inside the composition: no network, and file loading is unreliable. Inline the data into the HTML or into a script as a literal array.
- Compute word starts with plain arithmetic, never Date or random.

Word timing
  words = cue text split on spaces; weight = chars + 1; word.start = cue.start + (sum of earlier weights / total) * (cue.end - cue.start)

Animation (one paused timeline)
- Pop in: tl.fromTo(span, { opacity: 0, scale: 0.7, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: 0.14, ease: "back.out(2)" }, word.start)
- Active highlight: tl.to(span, { color: "#FFD60A", duration: 0.05 }, word.start) and back to white at the next word start.
- Show only 1-4 words per page for fast videos; show a whole cue (two lines) for calmer ones. Hide the cue clip before the next one begins: clips end on their own, no extra exit tween needed.
- Keep the cue clip end 0.05 s after the last word so the last word is readable.

Type and placement (1080x1920)
- Bold or extra-bold sans, 56-80 px (about 8 percent of the height), uppercase optional.
- 3-6 px black stroke (-webkit-text-stroke or text-shadow in four directions) plus soft shadow.
- Vertical position about 62-70 percent down; keep the bottom 280 px and the right 120 px clear. Stay within the middle 80 percent of the width.
- One accent colour for the active word, white for the rest.

Check
- Scrub the middle of three cues: exactly one cue visible, the highlighted word matches the spoken word, text inside the safe area. Long cues with six or more words need a smaller size or two lines.`,
}
