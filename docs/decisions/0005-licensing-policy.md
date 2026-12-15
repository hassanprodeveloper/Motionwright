# 0005. Licensing policy for bundled and borrowed code

Status: Accepted · Date: 2026-12-08 · Amended by 0015 (ffmpeg), 0017 (speech runtime), 0019 (app licence)

## Context

The app is open source and will be downloaded and used by many people. Several candidate repos have licenses that limit how they can be used or distributed.

## Decision

1. Each module's license is recorded in its manifest and checked when the version is pinned.
2. Permissive licenses (MIT, Apache-2.0, BSD) are fine to depend on and, where needed, redistribute with attribution.
3. Strong copyleft (AGPL, GPL) code is not bundled or linked. We may read it for ideas only.
4. Non-commercial or source-available licenses are not shipped. Examples decided so far:
   - Lemo-Opuscar: its code is MIT but its style prompts and guides are CC BY-NC 4.0. Not in v1. We will request a commercial license after launch.
   - OpenMontage: AGPL-3.0. Ideas only.
   - Remotion: special company license. Not a dependency; Hyperframes covers the need.
5. Cloud-dependent repos are skipped, because they conflict with local-first (0002). Example: vox-director, which needs a paid cloud API.
6. Voice-cloning models need a license and weights check before adoption. F5-TTS code is MIT but its pretrained weights may be non-commercial (unverified).
7. The app's own license must be compatible with everything it bundles. The leading choice is MIT or Apache-2.0. Decided in 0019: Apache-2.0.
8. Reference videos from third-party brands (for example in OpenDesign's motion-template library) are not bundled.
9. Anything we borrow is credited in a `NOTICE` file.

## Consequences

- Some attractive repos are excluded or deferred.
- Adding a module requires a licensing review. This is part of the manifest checklist.
- A relicensed upstream is handled by pinning the last permissive version or replacing the module (0003).

## Note (2026-12-09, slice 7): style pack sources

- `iart-ai/motion-skills`: GitHub reports MIT. Per-skill licences and the origin of any bundled prompts were not audited, so nothing is copied yet.
- `stickman-video-director`: no single official repo found. Forks report MIT, "Other" or no licence, so the origin is unverified.
- Result: the first two style packs ("Clean motion", "Stickman") are original text written for Motionwright. Upstream content may be adopted later only after a per-file licence check, and credited in `NOTICE`.

## Note (2026-12-09, slice 8): speech runtime

Kokoro and Whisper run in a separately downloaded Python runtime that contains GPL packages (`phonemizer`, eSpeak NG). Same pattern as ffmpeg (0015), recorded in 0017. Nothing GPL is bundled or linked.

## Note (2026-12-09, slice 10): brand kit files

No font or logo is bundled or hosted. Users supply their own files for brand kits; they are copied into the kit on the user's machine and nothing leaves it. The upload text says to use fonts the user has the right to use.

## Note (2026-12-09, slice 17): YouTube platform pack

The YouTube guide in `resources/platforms/youtube/` is adapted text (not code) from the repository `Jakeschincariol/youtube-agent-skill`, pinned at commit `a2feb2104981a375ffd4f87ee04f4f5344ac43c6` (no tags exist). Its `LICENSE` at that commit was read: MIT, "Copyright (c) 2026 Jake Schincariol"; the notice is kept in `resources/platforms/youtube/LICENSE-youtube-agent-skill` and the origin of each file is listed in `pack.json`. Only the hook shapes and rules of `skills/yt-script/hooks.json` were adapted, as short rewritten text; the Python tools were not used. The facts the app states as rules come from YouTube's own help pages (URL and fetch date in `facts.json`), not from the repository. Whether adapting MIT prompt text needs more than the notice stays on the slice 18 legal-review list.

## Note (2026-12-13, spec 061): iArt motion skills audited

All 19 `iart-ai/*` pack repos carry an MIT `LICENSE` (Copyright (c) 2026 iart.ai) and bundle no fonts, audio or media. This closes the slice 7 note. Their text is adapted into motion recipes (credited in `NOTICE`, commits pinned in each recipe). Most upstream samples use Remotion; they are rewritten for HyperFrames and no Remotion code is copied. Cloud (talking-head) and generation (generative-illustration) skills stay out (ADR 0002, 0008).
