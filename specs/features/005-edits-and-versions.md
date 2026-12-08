---
id: 005
title: Edits and versions
status: done # draft | approved | in-progress | done
---

## Goal

The user asks for changes in the chat, each change builds a new version (v1, v2, v3), any version can be played from a drawer, and rolling back makes an older version current and moves the newer ones to the trash.

## Rules taken from ADRs (not open)

ADR 0010: the newest version is current; edits always continue from the current version; previous versions are preview-only; roll back deletes newer versions into the trash (ADR 0009) and the next change takes the number after the highest remaining one; kind and destination stay locked. ADR 0011: the feedback log is part of the context on every turn; a "version note" is a chat block type. ADR 0016: playback uses `app-media://` and only reaches `versions/`.

## User stories

- As a creator, I want to ask for a change after a finished video, so that I get v2 without losing v1.
- As a creator, I want to watch any earlier version, so that I can compare before I decide.
- As a creator, I want to roll back to an earlier version, so that a bad edit is not permanent.
- As a creator, I want the agent to remember what I corrected, so that I never repeat myself.

## Acceptance criteria

- [x] After v1 is final, a new user message or "Request changes" starts an edit turn. The agent edits the current composition with `write_files` and calls `render`. The first successful draft after a final version creates `v(N+1)` with stage `draft`; its composition, settings and brief are snapshotted. v1 is never changed (tested).
- [x] Re-rendering a draft that is not final replaces that draft in place (slice 4 rule kept). Approving it renders its final; the version becomes `final`.
- [x] `Version` records the user's request that produced it (`request`, optional, one line). The current version is always the highest number.
- [x] Edits need no new plan approval. A failed edit render never creates a version and never changes the current one (tested).
- [x] The context sent on every turn lists all versions (id, stage, request) and marks the current one. Request-changes notes are appended to `feedback.md` by code, not by the model (tested); free-text corrections still use `record_feedback`.
- [x] A version drawer lists versions newest first with stage, time and request; selecting one plays it (draft or final file) with a "Preview only" label; the current one is marked. The drawer also shows the settings snapshot (kind and destination shown as locked) and the version's files.
- [x] Roll back to vK asks for confirmation naming the versions that will be removed. On confirm: versions above K move to `<generation>/.trash/<timestamp>/vN` (not under `versions/`, so `app-media://` cannot reach them: tested); `composition/`, `settings.json` (editable fields only) and `brief.md` are restored from vK; chat gets a `version-note` block; result blocks of removed versions are marked `removed` and show "Removed by roll back".
- [x] Numbering after roll back: current v3, roll back to v1, next edit is v2 (tested). A trashed v2 never collides with the new v2.
- [x] Roll back is refused while a turn or render runs for that generation (tested). Roll back to the current version is a no-op error.
- [x] Final render for v(N+1) works exactly like slice 4 (Approve renders the final; Retry; cancel; interrupted).
- [x] Covered by tests with `FakeAgent` and `FakeRenderer`; manual run in the real app: finish v1, request a change, v2 draft and final, play v1, roll back, edit again.

## Design

- **Version store** (`src/main/versions/store.ts`): `list`, `current` (highest number), `get`, `saveDraft` (replaces draft in place, or creates next number when current is final), `saveFinal`, `rollback({generationId, to})` returning removed ids. Trash helper `src/main/versions/trash.ts` (move only; expiry and undo UI belong to slice 16).
- **Schemas:** `Version` gains `request`. Block `version-note` `{id, text}`; `result` gains optional `removed: boolean`. New user message flows reuse `result-decision`.
- **Chat service:** `rollback(id, to)` in a small `src/main/chat/rollback.ts` (busy check, store call, restore, patch blocks, note). `build/run.ts` passes the request text to `saveDraft`.
- **IPC:** `versions:list` `{id}` -> `Version[]`; `versions:rollback` `{id, to}` -> `Version[]` (the remaining list). Event `chat:event` already carries block changes.
- **UI:** `VersionDrawer` and `VersionRow` (Astryx; read `docs/UI-ASTRYX.md`), version selector chip in the chat header, roll back dialog, `ResultBlock` removed state. Wireframe `#generation`. Hook `lib/use-versions.ts`, pure `lib/versions-view.ts`.
- **Prompt:** edit rules in `system-prompt.ts`: continue from the current composition, send complete files, do not rebuild from scratch unless asked, mention what changed in one line.

## Touches (for the orchestrator)

- Shared: `src/shared/version.ts`, `src/shared/blocks.ts`, **`src/shared/ipc/contract.ts`**
- Main: `src/main/versions/store.ts`, new `versions/trash.ts`, `build/run.ts`, `chat/service.ts`, `chat/apply.ts`, new `chat/rollback.ts`, `generations/context.ts`, **`agent/system-prompt.ts`**, new `ipc/handlers/versions.ts`, **`ipc/handlers/index.ts`**
- Renderer: `components/ChatPage.tsx`, `components/blocks/ResultBlock.tsx`, new `VersionDrawer.tsx`, `lib/use-versions.ts`, `lib/versions-view.ts`. Not `Shell.tsx`.
- No new dependencies. No change to `src/main/agent/tools.ts` or `shared/agent-tools.ts`.

## Out of scope

Gallery and its detail page (6), clear history and trash expiry or undo UI (16), style and checks (7), comparing two versions side by side, several outputs per generation.

## Tasks

- [x] Schemas: `Version.request`, `version-note` block, `result.removed`, `versions:list` and `versions:rollback` in the contract + tests
- [x] Version store: list, current = highest, next-number rule, `saveDraft` creates v(N+1) after a final + tests
- [x] Trash and `rollback` in the store (restores composition, editable settings, brief; numbering after roll back) + tests
- [x] Edit turn: request recorded on the version, request-changes note appended to feedback by code + tests (`FakeAgent`, `FakeRenderer`)
- [x] Context lists versions; system prompt edit rules; spawn-argument test unchanged + prompt test
- [x] `chat/rollback.ts` (busy refusal, patch removed result blocks, version note) + handlers `versions:*` and wiring + tests; `app-media` cannot reach trash (test)
- [x] `use-versions` and `versions-view` (pure) + tests
- [x] `VersionDrawer` with playback of any version and settings snapshot
- [x] Roll back confirmation dialog, version selector in the chat header, `ResultBlock` removed state
- [x] Manual run in the real app with the real CLI; mark spec done

## Decisions taken (for owner review)

1. **Trash location:** `<generation>/.trash/<timestamp>/vN`, inside the generation folder, outside `versions/`. Slice 16 adds the expiry sweep and undo UI. Alternative: one global trash folder.
2. **Roll back restores more than the video:** composition, editable settings and brief come back from the version snapshot (kind and destination never change). Alternative: restore the composition only.
3. **Edits need no new plan approval;** the original approval stays valid.
4. **Editing a draft that is not final** keeps the slice 4 rule (replace in place); only a final version spawns a new number.
5. **Result blocks of removed versions** stay in the chat, marked "Removed by roll back", instead of being deleted, so the conversation history stays truthful.
6. **Request-changes text goes to `feedback.md` automatically** by code, so it survives even if the model forgets to call `record_feedback`.
7. **Version carries the user's request** as a one-line label for the drawer; no AI-written changelog (saves tokens, no invention).
8. **Roll back is blocked while busy** rather than cancelling the running work.

## Built differently from the plan

- `versions:detail` `{id, versionId}` -> `{settings, files}` added as a third channel; the drawer needs the settings snapshot and file list, which `Version[]` does not carry.
- The three `versions:*` channels landed with their handlers in one commit (a contract channel without a handler fails typecheck).
- A session that is new or rebuilt (first turn after a roll back, a lost session) gets the current composition files in its context (capped at 12000 characters), because the agent has no file-reading tool and would otherwise write from memory of a removed version. Roll back also clears the stored CLI session id and records a decision line.
- Draft result blocks and final results only offer Approve or Request changes while they belong to the current version.

## Verified in the real app

Real Claude CLI and Hyperframes: v1 draft and final, a change request built v2 (request recorded), v1 played from the drawer (6 s, 1080x1920), roll back moved v2 to `.trash/<timestamp>/v2`, result blocks showed "Removed by roll back", the next edit became v2 again and continued from the restored v1 composition.

## Open questions

None.
