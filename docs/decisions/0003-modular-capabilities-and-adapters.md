# 0003. Modular capabilities and adapters

Status: Accepted · Date: 2026-12-08

## Context

The app builds on open-source repos (Hyperframes, Kokoro, style packs and others). Repos get abandoned, change their interfaces or change their licenses. We must be able to replace one without rewriting the app.

## Decision

The app depends on **capabilities**, which are interfaces we own, and never on a specific repo. Each repo is wrapped by an **adapter** that makes it fulfil one capability. A **module** is the combination of the upstream code and its adapter.

Capabilities for v1:

| Capability                                  | First module                                  |
| ------------------------------------------- | --------------------------------------------- |
| Renderer: composition folder to video file  | Hyperframes                                   |
| Voice: text, voice and speed to audio       | Kokoro                                        |
| Transcriber: audio to word timings          | Parakeet or Whisper                           |
| Music: duration and mood to audio           | local synthesis                               |
| Style pack: knowledge given to the AI       | iArt motion-skills, stickman-video-director   |
| Design guard: lint or review of output      | Impeccable, Hallmark, OpenDesign craft guides |
| Platform brain: platform-specific knowledge | youtube-agent-skill                           |

Planned later: Clipper, footage editor.

Two kinds of module:

- **Tool modules**: executables or libraries. They are installed, version-pinned and health-checked.
- **Knowledge modules**: skills and style packs given to the AI. They are text and cannot break the build.

Every module has a **manifest**: name, capability, pinned version (a tag or commit, never "latest"), source URL, license, install steps per OS, size, required or optional, health check and an optional fallback module.

Rules:

1. Only abstract where a swap is realistic. The list above is that list.
2. Each capability has one contract test that every adapter must pass.
3. In v1 only maintainers add or change modules, shipped with app updates. Users cannot install modules from a URL.
4. Upgrading a pinned version is a deliberate change with tests, not automatic.

## Consequences

- A dead or relicensed repo is replaced by writing one adapter and one manifest.
- Slightly more code up front than calling the repos directly.
- The registry of manifests drives onboarding, health checks and the repair flow.
- The v1 renderer, transcriber and audio interfaces should already accept footage as an input type so the recording-editing phase does not need new capabilities.
