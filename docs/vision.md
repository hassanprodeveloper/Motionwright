# Product Vision and Scope

Status: draft for review · Applies to: v1

## One-line vision

A free, open-source desktop app that lets anyone create consistent, good-looking motion graphics, videos, posters and carousels without showing their face, using the Claude Code subscription they already have. Everything is built and stored on their own computer.

## Who it is for

Early-stage content creators who:

- want to publish on YouTube, Instagram and LinkedIn but do not want to be on camera
- do not know GitHub, command lines or video tools
- want their content to look consistent and not like generic AI output
- have a decent laptop (macOS or Windows) and a Claude Code subscription

The creator is not expected to install or configure anything beyond the app itself. The app finds, downloads and sets up what it needs.

## Problem

Strong open-source tools for AI video and motion graphics exist (Hyperframes, motion-skills, Kokoro and others), but they are scattered across GitHub, require terminal skills, and give inconsistent results unless the AI agent is given good design guidance. Non-developers cannot use them, and even developers get generic output.

## What the product does

The user chats with an AI that asks the right questions. When the plan is settled, the app builds the asset and returns it. The app keeps a history, a brand kit and reusable settings so the next piece looks like the last.

### Core concepts (see `glossary.md` once written)

- **Brand kit**: colors, fonts, logo, style and preset voice. Users can have several. AI can help create one.
- **Collection**: a group of items (a YouTube playlist, a Shorts series, a Reels set) that share a brand kit and a destination preset.
- **Destination preset**: size, aspect ratio and length limits for a target (YouTube, Shorts, Reels, Instagram post, LinkedIn post, Ad).
- **Generation**: one chat-driven build that produces a video, poster, slider or PDF post. Every generation is kept in history.

## v1 scope

| Area | Included in v1 |
|---|---|
| Setup | Onboarding with health checks for the Claude CLI (missing, uninstalled later, not logged in), required tools and model downloads. Resumable downloads. |
| Generation | Single-item chat: the AI asks questions, then builds and returns the result. History of generations. |
| Output types | Motion-graphic video, poster or image, slider or carousel, PDF post. Images are rendered from HTML/CSS, not from image-diffusion models. |
| Brand kits | Create, edit, duplicate, delete. AI-assisted creation. A preset voice per kit. |
| Collections | Playlist-style grid of items. Shared brand kit and destination preset. |
| Destinations | YouTube, Shorts, Instagram (Reels, posts, sliders), LinkedIn (video, image, slider, PDF), Ads. |
| Audio | Preset voices, user-uploaded music, locally generated music. |
| Storage | Full create, read, update, delete on everything, a Storage screen, and cleanup of intermediate files. |
| Platforms | macOS and Windows. |

## Out of scope for v1 (deferred on purpose)

| Deferred | Why | Revisit |
|---|---|---|
| Voice cloning | Unproven on typical hardware and carries misuse risk. If added, voice will be recorded inside the app only, with no file import. | A near-future version, built from scratch. |
| Templates and gallery | Keep v1 simple. The right workflow will be clearer once the core is used. | After the core is stable. |
| Lemo-Opuscar styles | Its style prompts are CC BY-NC, so a commercial-use licence is needed before shipping them. | After launch, by requesting a licence from the author. |
| Clip extraction (long video into shorts) | No suitable permissively licensed tool chosen yet. | Later, as a new module. |
| Linux | Reduce the testing surface for v1. | After macOS and Windows are stable. |
| User-installed modules | Arbitrary code from a URL is a security risk. | Later, if a safe model is found. |

## Principles

1. **Local first.** Renders, assets, brand kits and history stay on the user's machine. The one exception is the model: prompts to Claude go to Anthropic through the user's own Claude Code. The app states this plainly.
2. **Code first, model second.** If something can be done with code (rendering, resizing, voiceover, captions, music, linting, storage), we do it with code. Claude is used only for the creative core: the planning conversation, script, scene design and edits. This keeps the user's Claude usage low.
3. **Modular.** Each external repo sits behind an adapter that we own, so a repo can be replaced or removed without rewriting the app. Modules are added by maintainers only in v1.
4. **No AI slop.** Output is guided by design guardrails (Impeccable, Hallmark and similar) so it does not look generic.
5. **Works on ordinary machines.** No hard minimum spec. The app detects what the computer can run and offers features accordingly.
6. **The user owns their data.** Everything can be viewed, edited and deleted, and the app helps keep storage from filling up.
7. **Simple first.** When in doubt, leave it out of v1 and add it once real use shows the need.

## Success looks like

- A non-developer installs the app, finishes onboarding without help, and gets a finished video in a single session.
- Videos in one collection look like they belong together.
- A typical generation uses far fewer Claude tokens than doing the same work by hand in a terminal.
- A dead upstream repo can be replaced by changing one adapter.

## Open questions

- Exact hardware thresholds for features that are heavy on slower machines. To be measured, not guessed.
- Which clip-extraction tool, if any, to adopt later.
- Final app license (must be compatible with all bundled modules; AGPL code is excluded).

## Risks to watch

- **Claude Code terms.** The app must drive the user's own installed Claude CLI. It must not extract credentials or call the API with the user's login. Check Anthropic's current terms before launch.
- **Upstream licensing.** Every module records its license in its manifest. Remotion (special license) and OpenMontage (AGPL) are not used as dependencies.
- **Overlap with Hyperframes Studio.** It has its own free app. Our value is brand kits, collections, destination presets, guided onboarding and history.
