import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-presentation-video',
  title: 'Slide deck rebuilt as a narrated video',
  group: 'social',
  useWhen:
    'Turn a slide deck or pitch into an auto-advancing narrated video with build-in reveals instead of a screen recording.',
  tags: [
    'presentation',
    'slides',
    'deck',
    'pitch',
    'narrated',
    'voiceover',
    'walkthrough',
    'investor',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/data-animation-skills',
    skill: 'presentation-video',
    commit: '49b0d47',
  },
  body: `Adapted from iart-ai/data-animation-skills (MIT) presentation-video; rewritten for HyperFrames and GSAP.

Rebuild, do not record
- Rebuild each slide as HTML and CSS in 1920x1080 at full resolution; text stays crisp. Take slide text and numbers from the user's deck exactly. Images and logos come from assets/.
- The deck is one argument, not N slides. Use a spine: problem (tension), insight (the turn), solution, proof (traction, demo, numbers), ask (one call to action).

Narration owns the clock
- Write the script per slide first, then voiceover with the audio tools, and read the sentence times they return. Each slide's data-start and data-duration come from its sentences; a slide lasts until its last sentence ends plus 0.4 s.
- Never time slides by feel and then fit the voice to them. If a slide has no narration, hold it 2-4 s.
- Reveal each bullet on the sentence that mentions it: its start time is the sentence start minus 0.1 s.

Build reveals: animate to reveal, never to decorate
- Enter: fade plus a 12-24 px rise, 0.25-0.5 s, power2.out.
- Stagger bullets 0.15-0.4 s apart, or one per sentence when narrated.
- Avoid fly-ins, spins, bounces and typewriters on body text; they compete with the voice.

  tl.fromTo(".s2 .b", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", stagger: 0.3 }, s2start + 0.3)

Slide-to-slide transitions
- Crossfade 0.3-0.4 s for most changes, a push (xPercent 100 to 0 with the old one moving -20) for steps in a sequence. One transition style for the whole deck; overlap the clips by the same time.
- Section dividers: a full-bleed title for 1.5-2 s with the section number, only when the deck has sections.

Keep it legible and on brand
- Body text at least 40 px at 1920x1080, titles 72-96 px, max 6 lines per slide, one idea per slide. Brand fonts and colours from the brand kit.
- Charts and numbers: animate once, settle, then hold; use the data-chart recipes if one exists for the chart type.
- Presenter-style progress: a thin bar at the bottom for the whole length is optional.

Workflow
- Slide list (title, bullets, notes, narration) as data, then generate the clips and tweens in a loop from it. One clip per slide on track 0; overlay clips (callouts, highlights) on track 2.
- Long decks over the target's maximum use segments (see the video skill) with one voiceover for the whole script.

Check
- Seek to the start of each slide plus 0.2 s and the end minus 0.2 s: the right slide, bullets in sync with the spoken line, nothing half-faded at a hold. The last slide holds the ask for at least 2 s.`,
}
