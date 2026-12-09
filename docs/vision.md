# Motionwright: Product Vision and Scope

Status: draft for review · Applies to: v1

## One-line vision

Motionwright is a free, open-source desktop app that gives content creators one place to make and edit consistent, good-looking videos, motion graphics, posters and carousels, using the Claude Code subscription they already have. Everything is built and stored on their own computer.

The long-term goal is a single home for a creator's whole workflow: generating motion-graphic content, and editing their own recordings (videos, podcasts, Reels and Shorts) with an LLM, without switching between tools.

## Who it is for

Early-stage content creators who:

- want to publish on YouTube, Instagram and LinkedIn
- do not know GitHub, command lines or video tools
- want their content to look consistent and not like generic AI output
- have a decent laptop (macOS or Windows) and a Claude Code subscription

Creators who prefer not to be on camera are well served by v1, but the product is not limited to them.

The creator is not expected to install or configure anything beyond the app itself. The app finds, downloads and sets up what it needs.

## Problem

Strong open-source tools for AI video and motion graphics exist (Hyperframes, motion-skills, Kokoro and others), but they are scattered across GitHub, require terminal skills, and give inconsistent results unless the AI agent is given good design guidance. Non-developers cannot use them, and even developers get generic output. Creators who want an LLM to edit their video can already do it through Claude Code, but only if they are comfortable in a terminal. This app puts that capability in one application.

## What the product does

The user chats with an AI that asks the right questions. When the plan is settled, the app builds the asset and returns it. The app keeps a history, a brand kit and reusable settings so the next piece looks like the last.

### Core concepts (see `GLOSSARY.md`)

- **Brand kit**: colors, fonts, logo, style and voice (a sample voice or your own). Users can have several. AI can help create one.
- **Collection**: a group of items (a YouTube playlist, a Shorts series, a Reels set) that share a brand kit and a destination preset.
- **Destination preset**: size, aspect ratio and length limits for a target (YouTube, Shorts, Reels, Instagram post, LinkedIn post, Ad).
- **Generation**: one chat that makes exactly one output (a video, image, slider or PDF post). Its kind and destination are chosen at the start and locked. Every build or edit creates a new version, and older versions can be played or rolled back to.

## Product phases

| Phase     | Focus                                                                                                                                                                                                                                     |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1**    | Generate motion graphics, videos, posters, sliders and PDF posts from a chat. No camera footage and no people on screen. Motion-graphic overlays and the fields around them (captions, lower-thirds, frames, icons, backgrounds).         |
| **Next**  | Upload the user's own recordings and edit them with an LLM: cuts, captions, overlays, B-roll and graphics on top of real footage. Formats: long videos, podcasts, Reels and Shorts. Includes finding short clips inside a long recording. |
| **Later** | Voice cloning, templates, further platforms and modules.                                                                                                                                                                                  |

The v1 architecture must not block the next phase. In particular, the renderer, transcriber and audio modules should already accept footage as an input type even though v1 does not expose it.

## v1 scope

| Area         | Included in v1                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setup        | Onboarding with health checks for the Claude CLI (missing, uninstalled later, not logged in), required tools and model downloads. Resumable downloads.                                                                                                                                                                                                                                                   |
| Generation   | Start dialog (kind and destination, locked), then a chat that opens with a settings form from the app. The agent asks follow-up questions, builds, shows progress and results in the chat, and applies edits as new versions (v1, v2, ...). Includes quick one-offs with no brand kit or collection. The agent stays on the generation, remembers feedback, and cannot change the locked kind.           |
| Gallery      | One page showing the current version of everything the user has generated, including collection items and one-offs. It is also the generation history. Opening an item shows its preview, its previous versions (preview-only, or roll back to one, which deletes the newer ones) and a button to continue in that generation's chat to modify it. Items can be filtered, renamed, exported and deleted. |
| Output types | Motion-graphic video, poster or image, slider or carousel, PDF post. Images are rendered from HTML/CSS, not from image-diffusion models.                                                                                                                                                                                                                                                                 |
| Brand kits   | Create, edit, duplicate, delete. AI-assisted creation. A voice per kit (sample or your own).                                                                                                                                                                                                                                                                                                             |
| Collections  | Playlist-style grid of items. Shared brand kit and destination preset.                                                                                                                                                                                                                                                                                                                                   |
| Destinations | YouTube, Shorts, Instagram (Reels, posts, sliders), LinkedIn (video, image, slider, PDF), Ads.                                                                                                                                                                                                                                                                                                           |
| Audio        | Voice and music libraries the user manages: 70 sample voices (from the downloadable voice pack) and your own voices (added or recorded; ADR 0021), uploaded narration recordings used as-is, locally generated music, uploaded tracks and an optional public-domain music pack. The agent can open the library from the chat.                                                                            |
| Storage      | Full create, read, update, delete on everything, a Storage screen, trash with undo, clearing old versions for selected generations or all, and cleanup of intermediate files.                                                                                                                                                                                                                            |
| Platforms    | macOS and Windows.                                                                                                                                                                                                                                                                                                                                                                                       |

## Out of scope for v1 (deferred on purpose)

| Deferred                                                    | Why                                                                                                                              | Revisit                                                |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Voice cloning                                               | Unproven on typical hardware and carries misuse risk. If added, voice will be recorded inside the app only, with no file import. | A near-future version, built from scratch.             |
| Templates (including any shared template library)           | Keep v1 simple. The right workflow will be clearer once the core is used.                                                        | After the core is stable.                              |
| Lemo-Opuscar styles                                         | Its style prompts are CC BY-NC, so a commercial-use licence is needed before shipping them.                                      | After launch, by requesting a licence from the author. |
| Editing uploaded recordings (video, podcast, Reels, Shorts) | The next phase. v1 focuses on generated motion graphics so the core is solid first.                                              | Next phase after v1.                                   |
| Clip extraction (long video into shorts)                    | Part of the recording-editing phase. No suitable permissively licensed tool chosen yet.                                          | Next phase, as a new module.                           |
| Linux                                                       | Reduce the testing surface for v1.                                                                                               | After macOS and Windows are stable.                    |
| User-installed modules                                      | Arbitrary code from a URL is a security risk.                                                                                    | Later, if a safe model is found.                       |

## Principles

1. **Local first.** Renders, assets, brand kits and history stay on the user's machine. What leaves it is prompts to Claude through the user's own Claude Code and, when web research is on (the default, visible and switchable), search text. The app states this plainly.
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
- Which clip-extraction and footage-editing tools to adopt for the next phase.
- How the app handles large uploaded video files (storage, proxies and speed on ordinary machines).
- Final app license (must be compatible with all bundled modules; AGPL code is excluded).

## Risks to watch

- **Claude Code terms.** The app must drive the user's own installed Claude CLI. It must not extract credentials or call the API with the user's login. Check Anthropic's current terms before launch.
- **Upstream licensing.** Every module records its license in its manifest. Remotion (special license) and OpenMontage (AGPL) are not used as dependencies.
- **Overlap with Hyperframes Studio.** It has its own free app. Our value is brand kits, collections, destination presets, guided onboarding and history.
