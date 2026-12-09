# 0019. The app is licensed Apache-2.0

Status: Accepted by delegated decision (owner to confirm) · Date: 2026-12-09 · Closes 0005 point 7

## Context

ADR 0005 point 7 left the app licence open between MIT and Apache-2.0 until before the first public release. Slice 18 (spec 018) prepares that release. The production dependency tree is permissive (MIT, ISC, Apache-2.0, BSD, CC0) plus one LGPL native library, `sharp-libvips`, which is a separate dynamic library (see `docs/THIRD-PARTY.md`). No GPL or AGPL package is bundled; ffmpeg and the speech runtime are separately downloaded programs (0015, 0017).

## Decision

- Motionwright's own code is licensed **Apache-2.0**. The full text is in `LICENSE`; `package.json` has `"license": "Apache-2.0"`.
- Reasons: an explicit patent licence and retaliation clause for a project that drives rendering, audio and ML runtimes and accepts outside contributions; a built-in `NOTICE` mechanism that the project already uses (0005 point 9); compatible with every bundled dependency.
- Our `speech.py` (0017) and the adapted YouTube pack text are under the same terms. The youtube-agent-skill MIT credit stays in `NOTICE`.
- Costs accepted: longer text, and modified files must state changes. Apache-2.0 is not compatible with GPL-2.0-only; we never combine with GPL code, so this does not apply.
- The copyright line reads "Motionwright contributors". The owner may replace it with a name or organisation.

## Consequences

- `NOTICE` carries the app's line, the MIT credit for adapted text, and third-party notices generated from the dependency tree (`scripts/notices.mjs`).
- MIT remains an acceptable alternative if the owner prefers; the switch is the `LICENSE` file, `package.json`, and this ADR.
- `docs/brand/` assets and fonts are not covered by this decision (owner choice, open).
- A lawyer has not reviewed this; see `docs/RELEASE-CHECKLIST.md`.
