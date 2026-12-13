import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'social-repo-launch',
  title: 'Open-source repo launch video',
  group: 'social',
  useWhen:
    'A launch or release video for a code project, built from the README, a command and its output (user supplies text).',
  tags: [
    'repo',
    'github',
    'open source',
    'launch',
    'cli',
    'release',
    'developer',
    'readme',
    'terminal',
  ],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/explainer-video-skills',
    skill: 'repo-launch-video',
    commit: '9daaea4',
  },
  body: `Adapted from iart-ai/explainer-video-skills (MIT) repo-launch-video; rewritten for HyperFrames and GSAP.

No network
- The composition cannot fetch the repo. Ask the user to paste the README, the install command, one real command with its real output, and the release notes if any. Use only what they paste. Do not invent features, numbers or output.

Collect the facts first
- Project name and one-line pitch (what it does and who it is for, in one sentence).
- The pain it removes (the before).
- Install or run command, verbatim.
- One real example: input, command, output.
- Two to four standout features, each demonstrable.
- Licence, version, URL for the end card.

Pick one spine
- Before to after: the painful version of the task (many lines of boilerplate, a long manual command), then it collapses into the project's one-liner.
- Watch it work: for a CLI or generator, type the command, show the real output arriving, one variation, then the install line. Output is the hero.
- What is new: for a release: the version number, 2-4 changes each shown working, then the upgrade command.

Direct it as one stage, not slides
- One dark canvas (1920x1080 or 1080x1920), a terminal or editor window in the centre, code in a monospace font at 32-44 px so it is readable on a phone.
- Camera moves instead of cuts: scale and translate the window onto the line that matters; dim the rest to 40 percent opacity.
- Typing: reveal characters with a timeline tween on a step ease (steps) or per-character spans with a stagger of 0.03-0.05 s. The cursor blinks with an explicit repeat count, not forever.
- Output appears line by line, 0.1-0.2 s per line. Never type fake output; paste what the user gave.
- Syntax colours: 3-4 colours maximum from the palette; comments dimmed.

Timing (about 25 s)
- 0-3 s: name and pitch.
- 3-9 s: the before (pain).
- 9-19 s: the project at work, one real example.
- 19-23 s: two features as short labels over the same stage.
- 23-25 s: install command and URL, held 2 s.

  tl.fromTo(".cmd .ch", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.04 }, 9.5)
  tl.to(".stage", { scale: 1.6, x: -300, y: -120, duration: 0.8, ease: "power3.inOut" }, 13)

Check before handing over
- Every command and output line matches the pasted text exactly. The longest line fits without wrapping or scaling below 30 px. The URL and licence on the end card are right. Frame 0 already shows the project name.`,
}
