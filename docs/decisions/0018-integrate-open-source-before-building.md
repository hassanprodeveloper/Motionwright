# 0018. Integrate open source before building

Status: Accepted · Date: 2026-12-09 · Owner rule

## Context

Motionwright's promise is that technical and non-technical people get one app and do not repeat setup across many separate projects (Python runtimes, ffmpeg, TTS, scrapers, renderers). Much of what we need already exists as open source on GitHub.

## Decision

- **Core rule:** for every feature, module and planned future module, search GitHub first. Use an existing open-source repo or package when it fits. Adapt parts of one when it only partly fits. Build from scratch only when nothing usable exists.
- Motionwright is the **single place that combines these projects**: the app installs, versions, health-checks and runs them (the module system, ADR 0003/0015/0017), so users never set up each project themselves.
- Every spec has a `## Prior art` section: candidates found, licence (SPDX), maintenance, and the choice (use whole / adapt parts / inspiration / none usable and why). Scouting is done by `mw-researcher` from official repos only.
- Licence gate (ADR 0005): permissive licences (MIT, Apache-2.0, BSD, ISC) may be bundled or linked. GPL/AGPL programs only as separately downloaded programs run as subprocesses (ADR 0015, 0017). Unclear licence: stop and ask the owner.
- Integration shape: prefer a capability port plus an adapter around the project (ADR 0003), so a project can be swapped without touching callers. Pin exact versions and checksums. Keep upstream attribution in `docs/THIRD-PARTY.md`.
- Adding an npm dependency is allowed under this rule when the spec's Prior art names it and the reason.

## Consequences

- Specs cost one scouting step; builds get shorter and better tested.
- We carry upstream maintenance risk; pinning, adapters and health checks contain it.
- Existing slices built before this rule (9, 10) get a prior-art review after merge.
