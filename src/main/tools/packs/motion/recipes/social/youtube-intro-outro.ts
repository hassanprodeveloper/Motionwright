import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-youtube-intro-outro',
  title: 'YouTube intro sting and end-screen outro',
  group: 'social',
  useWhen:
    'A 3-5 s channel intro or a 20 s end screen with room left for YouTube end-screen elements.',
  tags: [
    'youtube',
    'intro',
    'outro',
    'end screen',
    'logo sting',
    'subscribe',
    'channel',
    'branding',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/youtube-video-skills',
    skill: 'youtube-intro-outro',
    commit: '56115b5',
  },
  body: `Adapted from iart-ai/youtube-video-skills (MIT) youtube-intro-outro; rewritten for GSAP.

Two hard rules
- Intro 3-5 s, never longer. Viewers leave on long logo reveals.
- The end screen runs 5-20 s, and YouTube lays its own elements (video card, subscribe, playlist) over it later. Your video must leave those areas empty.

Intro: logo sting (16:9, 1920x1080, 3.5 s)
- Windup 0-0.8 s: a build (shapes converge, a line draws), logo not yet readable.
- Impact at 0.8 s: the logo snaps to full size with a white flash (a full-frame white div, opacity 0 to 0.9 to 0 in 0.15 s).
- Settle 0.8-1.2 s: overshoot relaxes (scale 1.12 to 1, back.out(1.7)), tagline fades in.
- Hold 1.2-3.5 s: brand legible, then cut to content. Keep the last frame clean so the hard cut works.
- If the user has a sound hit, set the impact on its first beat time; otherwise choose 0.8 s.

  tl.from(".logo", { scale: 0.2, opacity: 0, duration: 0.5, ease: "expo.in" }, 0.3)
  tl.fromTo(".flash", { opacity: 0 }, { opacity: 0.9, duration: 0.05 }, 0.8)
  tl.to(".flash", { opacity: 0, duration: 0.2 }, 0.85)
  tl.fromTo(".logo", { scale: 1.12 }, { scale: 1, duration: 0.4, ease: "back.out(1.7)" }, 0.85)
  tl.from(".tagline", { y: 20, opacity: 0, duration: 0.35, ease: "power3.out" }, 1.1)

Outro: end-screen layout (20 s, 1920x1080)
- Branding (logo, channel name, a short thank-you line): left third only, top-aligned.
- Leave these areas empty (draw a dim placeholder box or a subtle frame so the user knows they are intentional):
  - Next-video card, 615x345 native size: upper-right or centre-right.
  - Subscribe or channel circle, 294x294: right side, near the vertical centre, off the edge.
  - Playlist or link card, 294x294: beside the video card.
- Place the cards on a 1920x1080 grid with a 5 percent margin, no text in those boxes. The user adds the real elements in YouTube Studio; tell them the times to enable them (usually from the first 2 s).
- Background keeps moving slowly (slow gradient drift, ease "none") so the 20 s does not feel frozen.
- Animate the frame boxes in with a staggered fade (0.1 s apart) at 1-2 s; hold still after.

Reusable brand template
- Keep logo, colours, tagline and channel name in constants at the top of the script; the same file renders the intro and the outro by changing a few values. Use brand kit colours and fonts.
- Use the same easing and the same accent for both so they feel like one pair.

Check
- Frame 3.5 s of the intro: logo and tagline readable. Outro at 10 s: nothing outside the left third except the dim placeholder boxes; the right two thirds hold no text or logos.`,
}
