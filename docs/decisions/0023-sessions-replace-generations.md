# 0023. Sessions replace generations; outputs have versions

Status: Accepted · Date: 2026-12-11 · Supersedes 0010, 0014 · Amends 0011

## Context

A generation was one chat locked to one kind and destination, with one output. The harness chat can make several things in one conversation (a brand kit, a logo, a thumbnail, a video).

## Decision

1. **Session** is the only chat unit: id, title, status (`working | needs-you | done | failed | idle`), engine and engine session id, and `state` (the bearings: brief, brand kit id, plan, loaded tools, notes). `session.json` is the source of truth; `chat.ndjson` is the append-only audit log.
2. **Output** is a named artifact a session makes (video, image, pdf, logo, audio, brand kit). Each output has versions v1..vn; a revision makes a new version; rollback makes an older version current and moves newer ones to the trash.
3. Kind and destination are no longer locked per chat; they are per output (destination presets become tool input).
4. The design brief is session state written by a tool, not a separate feature.
5. **Sidebar** lists all sessions, newest first; **tabs** show open sessions (max 8). Gallery, collections and storage read outputs across sessions.
6. **No migration:** on first launch of this version, old `generations/`, `brand-sessions/` and `brand-kits/` data are deleted.

## Consequences

- Chat, gallery, versions and storage code is rewritten around sessions and outputs.
- ADR 0010 (one generation, one output) and 0014 (design brief feature) no longer apply.
