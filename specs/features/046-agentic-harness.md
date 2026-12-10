---
id: 046
title: Creator harness (umbrella)
status: approved
---

## Goal

Turn Motionwright into a Claude-Code-style harness for content creators: one chat agent that discusses what the user wants and makes it with tool packs (video, image design, logo, brand kit, audio, research), with sessions in a sidebar, tabs, a global job queue and dynamic tool loading.

## Sources of truth

- Product: `docs/PRD.md` (requirements R1–R9, non-goals, success criteria).
- Decisions: ADR 0020 (one harness, swappable engines), 0021 (dynamic tool loading), 0022 (job queue, auto-resume), 0023 (sessions and outputs).
- Architecture: `docs/HARNESS-ARCHITECTURE.md`. Build method and ownership: `docs/BUILD-PLAN.md`.
- Research: `docs/research/*.md`.

## Child specs (one per workstream)

| Spec | Workstream | PRD |
|---|---|---|
| 047 | Engine and turn runner | R2, R5 (auto-resume), R6 (bearings) |
| 048 | Tool platform: catalog, discovery, MCP, search eval | R3 |
| 049 | Job queue and queue sheet | R5 |
| 050 | Sessions, tabs, shell and chat UI | R1, R2, R9 |
| 051 | Creative packs: video, image design, logo, brand kit, verify | R4, R6 |
| 052 | Support packs: audio, research, studio | R4 |
| 053 | Outputs, element library, @-mentions, gallery, collections, storage, activity | R7, R8 |

## Acceptance (umbrella)

- [x] Every child spec is `done`.
- [x] No `*.pending.test.*` files remain; `pnpm check` is green.
- [ ] Search eval ≥ 90 % top-5; scenario evals pass on the fake engine.
- [ ] PRD success criterion: "make me a thumbnail for this video" → exported PNG in one session.

## Prior art

See `docs/research/harness-prior-art.md`, `harness-oss-architectures.md`, `harness-apps-and-media.md`. Reused: existing in-process MCP bridge (same pattern as opencode, MIT), HyperFrames (Apache-2.0), MiniSearch (MIT), existing local modules. Ideas only: opcode, claudecodeui (AGPL), ComfyUI (GPL).
