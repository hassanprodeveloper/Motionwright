# 0006. Platforms and hardware

Status: Accepted · Date: 2026-12-08

## Context

The app will be used by many people on very different computers. Supporting every OS and setting a high minimum spec would shrink the audience and multiply testing.

## Decision

- **v1 platforms:** macOS (Apple Silicon and Intel) and Windows (x64). The shell is Electron. Linux comes after both are stable.
- **No hard minimum hardware spec.** The app detects the machine (CPU architecture, RAM, free disk, GPU) during onboarding and enables whatever can run. A feature that cannot run is shown with the reason, not hidden.
- **Heavy downloads are opt-in and sized up front.** Onboarding shows each download's size, installs required modules first, skips optional ones if the user chooses, resumes interrupted downloads and re-checks everything on each launch.
- **Isolated tools.** The app manages its own copies of ffmpeg, a browser engine and a Python environment instead of relying on whatever is installed (for example Homebrew). Tools are pinned per OS.
- **Measure, don't guess.** Speed expectations for heavy features (for example future voice cloning) are measured on real machines before they are promised.

## Consequences

- Per-OS download manifests and tests are needed for every tool module.
- The core product (brand kits, styles, posters, videos with preset voices) must work on a modest CPU-only machine.
- A "copy diagnostics" action in the app helps users report problems on hardware we cannot test.
- Slow machines get slow renders, not blocked features. The UI shows progress, supports cancel and retry, and keeps jobs resumable.
