# Decisions made while the owner was away

Each entry: what was decided, why, and how to change it. Owner reviews and may override.

## Slice 4 (build and watch)
- Video playback via a read-only custom protocol limited to generation folders; Electron security flags unchanged (owner approved the recommended option). ADR written by the builder.
- Two-stage render: low-res draft first, full HD final only after the owner approves the draft (owner decision).
- Failed render goes back to the agent automatically, capped retries, then error block with Retry (owner decision).
- Generic-looking output accepted until slice 7; temporary canvas sizes per kind (see spec 004).

## Process
- Workflow copied from the Kine app: see `docs/WORKFLOW-FROM-KIND.md` and `.claude/agents/mw-*.md`.
- Orchestrator delegates all building, review and verification to workers; compacts after each slice.
- Where a spec has an open question the ADRs don't cover, the recommended option is chosen and logged here.

## Slice 4 outcome (needs owner confirmation)
- **ffprobe module** added (same pinned ffmpeg-static b6.1.1 release; Hyperframes fails without it). Noted under ADR 0015. Confirm it is within the ADR.
- Draft is not smaller than final: Hyperframes cannot render below the canvas, so the draft is 15 fps at draft quality.
- Compositions load GSAP from a CDN, so rendering needs internet (consider bundling GSAP locally later).
- Retry re-renders the current composition rather than starting an agent turn.
