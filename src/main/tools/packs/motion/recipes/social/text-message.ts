import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-text-message',
  title: 'Animated text-message conversation',
  group: 'batch',
  useWhen:
    'A chat thread that plays out message by message with a typing indicator, one video per conversation.',
  tags: ['text message', 'chat', 'imessage', 'bubbles', 'typing', 'story', 'conversation', 'batch'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/text-message-video-skills',
    skill: 'text-message-animation',
    commit: 'f19d6d8',
  },
  body: `Adapted from iart-ai/text-message-video-skills (MIT) text-message-animation; rewritten for HyperFrames and GSAP.

Script first, render second
- The conversation is data: [{ "from": "me" | "them", "text": "...", "pauseBefore": 0.6 }]. Write the array, then generate the HTML and timeline from it with plain loops. Never hand-place bubbles.
- Keep messages short (under 12 words). A long reply is two bubbles.

Layout (1080x1920 portrait, phone look)
- Fake status bar at the top (keep 120 px), app header with avatar and name (150 px, pinned), message area, fake compose bar at the bottom (keep 360 px clear because platform UI covers it).
- Bubbles stay in the middle 88 percent of the width. Sent bubbles right-aligned in the accent colour with white text, received bubbles left-aligned in light grey with dark text. Max bubble width about 70 percent; radius 36 px; the tail optional.
- Group consecutive messages from the same sender: small gap (8 px) inside a group, larger (24 px) between groups.

Timing from the array
- t = 0.6 s start. For each message: if it is from "them", show the typing indicator for 0.8-1.4 s (about 0.05 s per character, clamped) before it; sent messages need no indicator, just 0.3-0.5 s of "typing" in the compose bar.
- Bubble appears at t, then t += reading time = 0.6 + words * 0.25, then the next message. Add pauseBefore for dramatic beats.
- Total duration = final t + 1.5 s hold. Set data-duration from it.

Bubble animation
  tl.fromTo(bubble, { opacity: 0, scale: 0.6, y: 24, transformOrigin: side }, { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: "back.out(1.6)" }, t)
- Typing indicator: three dots in a grey bubble; dots pulse with yoyo repeat counted to fit the window (use an explicit repeat count, never repeat: -1), then the indicator fades out 0.05 s before the bubble appears.
- Pre-hide every bubble with tl.set(bubble, { opacity: 0 }, 0).

Auto-scroll
- Wrap all bubbles in one container. After each new bubble, if its bottom passes the visible area, tween the container y by the bubble height plus gap (0.3 s, power2.out). Measure heights at write time from the font metrics you chose: use fixed line heights and estimate lines from character counts, or give each bubble an explicit height.

Extras
- Read receipt "Delivered" or "Read" under the last sent message, fade in 0.4 s after it.
- Timestamps between groups, small and grey.
- Reactions: a small emoji-free badge shape (a circle with a heart icon in SVG) scaling in on the target bubble.
- Do not use emoji as icons; use SVG shapes.

One video per row (batch)
- A table of conversations becomes many videos with video_batch (spec 061 S4): one composition template, one row per conversation (names, avatar colour, messages array). Keep all variable text in the data and never edit the template per row.

Check
- Scrub right after three different messages: the newest bubble is fully inside the message area and above the compose bar; no bubble is cut off; the typing dots are gone when its message shows.`,
}
