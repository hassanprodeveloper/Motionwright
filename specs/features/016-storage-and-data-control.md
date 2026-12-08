---
id: 016
title: Storage and data control
status: draft # draft | approved | in-progress | done
---

## Goal

A Storage page shows how much space each kind of data uses, clears caches and old version history (selected generations or all, current versions kept) with the space freed shown first, brings deleted items back from a trash that empties itself, removes and reinstalls downloaded modules, warns when the disk is nearly full, and exports the whole data folder.

## Rules taken from ADRs (not open)

ADR 0009: a Storage screen shows space by type; intermediates are cleaned automatically and can be cleared by hand; deletions go to a short-lived trash and can be undone; modules and models can be removed and reinstalled; the user can export (or move) the data folder. ADR 0010: the current version is always the highest number, rollback sends newer versions to the trash, and the next version takes the number after the highest remaining one, so clearing history never renumbers. ADR 0002: everything stays on this computer, no account. ADR 0006: free disk is detected and shown; heavy downloads are sized first. ADR 0003: modules are pinned downloads with a manifest. Roadmap slice 16 and architecture section 7 (layout, ownership, "Trash and storage"). Spec 006 left "trash expiry and trash browser" to this slice; spec 005 left "expiry and undo" of version trash to it.

## Facts checked on the current code (2026-12-09)

- Roots under `app.getPath('userData')`: `data/generations/<id>/`, `data/libraries/{voices,music}/`, `data/trash/`, `tools/` (module files plus `state.json`), `settings.json`. There is no `logs/` or `brand-kits/` yet at this commit (brand kits are slice 10; this spec reads whatever folders exist).
- Two trashes exist: the global `data/trash/<generationId>-<ISO timestamp>` (generation delete, `generations/trash.ts`; library deletes also use `data/trash`, `library/store.ts`) and a per-generation `<generation>/.trash/<ISO timestamp>/vN` (rollback, `versions/trash.ts`). Neither expires.
- Inside a generation: `versions/vN/` (output, composition, `snapshot`, `thumb.jpg`), `work/`, `audio-work/`, per-job render temp folders (`VersionStore.tempDir`, kept after failure), `research/`, `chat.jsonl`, state files.
- `ModuleService.repair(id)` only removes the entry in `state.json` and reinstalls; it never deletes the module's files, so there is no "remove" yet (`modules/service.ts`, `modules/state.ts`).
- `freeDiskBytes` already exists (`fs.statfs` in `modules/wire.ts`, `machine/detect.ts`). Settings file has only `claude` and `research` keys (`shared/settings.ts`).
- Hyperframes is delivered "bundled" from the app's own `node_modules` and cannot be removed; only downloaded modules (ffmpeg, ffprobe, browser, speech runtime, voices, whisper) can.

## User stories

- As a creator, I want to see what is using my disk, so that I know what to clean.
- As a creator, I want to clear old versions but keep the current ones, so that I free space without losing my work.
- As a creator, I want to see how much space an action will free before I confirm.
- As a creator, I want to undo a delete for a while, and know when the trash empties itself.
- As a creator, I want to remove a downloaded tool and get it back later.
- As a creator, I want a copy of all my data in one file, so that I can back it up or move it.

## Acceptance criteria

- [ ] **Accounting:** `storage:usage` returns bytes per category: `outputs` (files of each generation's current version), `history` (every older version), `working` (`work/`, `audio-work/`, render temp folders, thumbnails), `libraries`, `trash` (both trashes), `modules` (per module, from `tools/`), `other` (everything else under the data folder), plus `freeBytes` and a per-generation breakdown (id, title, outputs, history). A pure classifier maps a relative path to a category (tested for every folder in the layout and for an unknown path). Symlinks are not followed and counted once. A missing folder is zero, an unreadable one is skipped and counted as `unreadable` (shown), never an error.
- [ ] **Cache cleanup:** `storage:clearCaches` removes `working` files that are safe to rebuild (thumbnails, leftover render temp folders, `audio-work` intermediates of generations with a final soundtrack). It never touches current version files, a running render or a busy generation (checked through the same busy check roll back uses). It reports bytes freed. A dry run returns the same number without deleting (tested with a fake file system).
- [ ] **Clear history:** `storage:clearHistory {ids | 'all', dryRun}` permanently deletes every version except the current one for the chosen generations (architecture: "permanently on clear history"; the per-generation version trash is emptied too). The current version, its number and its `snapshot` stay; the next version still takes the next number after the highest remaining one (tested). Refuses a generation while a turn or render runs, and says which. The dry run returns bytes per generation and in total.
- [ ] **Preview before confirm:** the UI always runs the dry run first and shows "Frees 1.4 GB from 12 generations"; the confirm button names the same amount. A second confirmation is not used; the dialog says "cannot be undone".
- [ ] **Trash:** `storage:trashList` lists both trashes in one list (kind: generation, version set, library entry; name, deletedAt, size, expiresAt). `storage:trashRestore {trashId}` puts an item back (generation and library entries reuse the existing restore, version sets are restored only when no newer version took the number, otherwise the item is shown as "cannot restore" with the reason). `storage:trashEmpty {trashId?}` deletes one item or all permanently, with the freed size shown first. Items older than 14 days are deleted by a sweep at app start and when the Storage page opens (tested with an injected clock). Existing undo toasts keep working unchanged.
- [ ] **Modules:** `modules:remove {id}` deletes the module's folder under `tools/` and its `state.json` entry, and the module shows as "missing" with its size and an Install button (the existing install, resumable). It refuses while that module is in use by a running job, and refuses `required` bundled modules (Hyperframes). The page lists each module with installed size and "Remove" or "Install". Removing the speech runtime tells the user narration stops working until reinstalled (text from the manifest purpose).
- [ ] **Export:** `storage:export` asks main to open a save dialog and writes one `.zip` of `data/` (generations, libraries, brand kits when present) plus `settings.json`. It excludes `data/trash`, every `.trash`, render temp folders and downloaded modules (they can be downloaded again). Progress events, cancel, and a partly written file is deleted on cancel or failure. Files over 4 GB work (ZIP64). A manifest `motionwright-export.json` inside the zip records the app version, date and counts. The renderer never touches files or dialogs.
- [ ] **Low disk:** when free space on the data volume is under 5 GB the Storage page and the Home page show a warning with a link to Storage; under 1 GB the Storage page says so in an error style. Checked at start and when Storage opens; no polling. Numbers are constants in one file.
- [ ] **Automatic cleanup:** a successful final render already removes intermediates (spec 008); this slice adds the same cleanup for render temp folders older than one day at start (tested with an injected clock).
- [ ] **Tests and manual run:** all tests use a fake file system or a temp folder, an injected clock and a fake dialog. Manual run in the real app: make three generations with several versions, open Storage, compare sizes with `du`, clear history for one, undo a delete, remove and reinstall the browser module, export and open the zip.

## Design

- **Storage domain:** `src/main/storage/` with `classify.ts` (path to category), `usage.ts` (walker, concurrency 8, injected `fs` subset), `clean.ts` (caches), `history.ts` (clear history, uses the version store list and its busy check), `trash.ts` (unified list, expiry, restore, empty), `export.ts` (zip writer, injected dialog), `wire.ts`. Each file under 150 lines.
- **Schemas** in `src/shared/storage.ts` (`StorageCategory`, `StorageUsage`, `ClearPreview`, `TrashItem`, `ExportProgress`); `src/shared/modules.ts` unchanged except the remove input.
- **IPC** in `contract.ts`: `storage:usage` `{}` -> `StorageUsage`; `storage:clearCaches` `{dryRun}` -> `{bytes}`; `storage:clearHistory` `{ids | 'all', dryRun}` -> `{bytes, perGeneration}`; `storage:trashList` `{}` -> `TrashItem[]`; `storage:trashRestore` `{trashId}` -> void; `storage:trashEmpty` `{trashId?}` -> `{bytes}`; `storage:export` `{}` -> `{saved}` (progress as the event `storage:exportProgress`); `modules:remove` `{id}` -> `ModuleView`.
- **UI** (Astryx, read `docs/UI-ASTRYX.md`): `StoragePage` (bar by category, per-generation table with "Clear history", cache and trash cards, module list, export button, low-disk banner), `ClearHistoryDialog`, `lib/storage-view.ts` (pure byte formatting and percentages) and `lib/use-storage.ts`. The `storage` nav item is a placeholder in `Shell.tsx`. Wireframe `#storage`.
- **Data:** no new persisted index; sizes are computed on request and cached in memory for 60 seconds. One new setting is not needed (14 days and 5 GB are constants).

## Prior art

Checked 2026-12-09 from the npm registry (`registry.npmjs.org/<pkg>`) and `api.github.com/repos/<repo>` (fields `license.spdx_id`, `pushed_at`).

| Candidate                                                                | Licence (SPDX)                                                                              | Last release / push                     | Fit and choice                                                                                                                                                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get-folder-size` 5.0.0 (alessioalex)                                    | npm says MIT; GitHub reports no licence and `LICENSE` is a 404 on `master`                  | published 2024-07-20; pushed 2025-06-20 | Folder size only, no categories, no symlink or "unreadable" accounting. Licence file missing: not used (rule: unclear licence, stop). Own walker needed anyway for the classifier.              |
| `fast-folder-size` 2.4.2                                                 | npm field is the non-SPDX string "AWISC"; GitHub says NOASSERTION; no `LICENSE` on `master` | published 2026-09-23                    | Native `du`/Win helper plus a dependency; unclear licence. Not used.                                                                                                                            |
| `check-disk-space` 4.0.0 (Alex-D)                                        | MIT                                                                                         | published 2026-10-22                    | Free-space only. Node's `fs.statfs` is already used in the app. Not needed.                                                                                                                     |
| `archiver` 8.0.0 (archiverjs)                                            | MIT                                                                                         | published 2026-05-08; pushed 2026-12-07 | Full zip and tar streaming, but 9 dependencies (async, tar-stream, zip-stream, readdir-glob and more). More than the job needs. Kept as fallback.                                               |
| **`yazl` 3.3.1 (thejoshwolfe)**                                          | **MIT**                                                                                     | published 2024-11-23; pushed 2026-03-14 | Streaming zip writer, one dependency (`buffer-crc32`), uses ZIP64 "where necessary" (its README). Same author as `yauzl`, which `extract-zip` (already in the app) uses. **Chosen for export.** |
| `fflate` 0.8.4 (101arrowz)                                               | MIT                                                                                         | published 2026-12-07                    | Fast, no dependencies, but its streaming zip API is lower level; no ZIP64 claim checked. Not chosen.                                                                                            |
| `trash` (OS recycle bin)                                                 | not checked                                                                                 | not checked                             | Our trash is in-app and undoable (ADR 0009); sending to the OS bin would break Undo and restore. Not used (not fetched; reasoning only).                                                        |
| Node built-ins (`fs.cp`, `fs.statfs`, `fs.readdir` with `withFileTypes`) | n/a                                                                                         | n/a                                     | Used for walking, copying and free space.                                                                                                                                                       |

Result: **use `yazl` (new npm dependency, reason: reuse-before-build; the alternative is writing a ZIP64 writer). Write the size walker and classifier ourselves** (no candidate has categories or a licence we can verify). Add `yazl` to `docs/THIRD-PARTY.md` with its licence and version.

## Touches (for the orchestrator)

- Shared: new `src/shared/storage.ts`; **`src/shared/ipc/contract.ts`** (8 channels, 1 event); `src/shared/modules.ts` (remove input).
- Main: new `src/main/storage/`, new `ipc/handlers/storage.ts`, **`ipc/handlers/index.ts`**, `ipc/handlers/modules.ts` (`modules:remove`), `modules/service.ts`, `modules/state.ts` (delete module files), `generations/trash.ts` and `library/store.ts` (read-only use of the trash layout; export a shared trash naming helper), `versions/store.ts` (a `clearHistory` method and a tested "delete versions except current"), `versions/trash.ts`, `src/main/index.ts` (sweep at start, dialog wiring).
- Renderer: **`components/Shell.tsx`** (storage page), new `StoragePage.tsx`, `ClearHistoryDialog.tsx`, `lib/storage-view.ts`, `lib/use-storage.ts`, `HomePage.tsx` (low-disk banner).
- Dependencies: `yazl` (and `@types/yazl` if the package ships no types; check at install). `package.json` and the lockfile are parent-owned hot files (wave-prep commit).
- Does not touch `system-prompt.ts`, `agent/*`, `build/*`, `media/serve.ts`, Electron security flags.
- Conflicts: 015 collections and 010 brand kits add folders the classifier must know; land the classifier after them or keep the `other` fallback. Spec 018 uses the same Settings and diagnostics areas (disk numbers); no file overlap.

## Out of scope

Moving the data folder to another place (see Decisions), importing an export back, scheduled or automatic history clearing, per-file browsing, deduplication, cloud backup, OS recycle bin, trash for module removal, compressing old versions, quotas.

## Tasks

Each task is tests first, then code, one Conventional Commit, `pnpm check` green.

- [ ] Docs: add `yazl` to `docs/THIRD-PARTY.md`; amend ADR 0009 note "export done, move deferred" (decision doc)
- [ ] Schemas: `StorageCategory`, `StorageUsage`, `TrashItem`, `ClearPreview`, channels and event in the contract + schema tests
- [ ] Path classifier (`classify.ts`) over the real layout + tests
- [ ] Usage walker with injected fs, symlinks, unreadable folders, per-generation breakdown + tests
- [ ] `storage:usage` handler, in-memory 60 s cache, free space + tests
- [ ] Cache cleanup with dry run and busy refusal + tests
- [ ] Version store: delete all but the current version, numbering kept + tests (including the 006/005 rollback numbering rule)
- [ ] Clear history for selected and all with preview and busy refusal + tests
- [ ] Unified trash list with sizes and expiry, injected clock + tests
- [ ] Trash restore (version sets conflict rule) and empty + tests
- [ ] Expiry sweep at start and stale render temp cleanup + tests
- [ ] `modules:remove` (files plus state, refuse required or in use) and reinstall path + tests
- [ ] Export: yazl writer, exclusions, ZIP64 path via a synthetic large-file test hook, progress, cancel, cleanup, fake dialog + tests
- [ ] Handlers `storage:*` and wiring + tests
- [ ] `storage-view` and `use-storage` (pure logic first) + tests
- [ ] `StoragePage`: usage bar, per-generation table, cache and trash cards, low-disk banner (also on Home)
- [ ] `ClearHistoryDialog` and trash/restore/empty UI; module remove and install UI; export button and progress
- [ ] Manual run in the real app (see criteria); mark spec done

## Decisions taken (for owner review)

1. **Trash expiry is 14 days** for every trash item, swept at start and when Storage opens. "Short-lived" in ADR 0009 gives no number. Alternative: 30 days (more safety, more disk).
2. **Clear history deletes permanently** and also empties the per-generation version trash, because architecture section 7 says "permanently on clear history"; the preview and the "cannot be undone" wording protect the user.
3. **Current versions are never cleared,** including drafts; a draft that is current stays a draft.
4. **Export only; moving the data folder is deferred.** ADR 0009 says "export or move". Moving needs the data path to be configurable before the app is ready and a restart; export covers backup and migration. Alternative: add a "Move data folder" setting later with its own ADR.
5. **Export excludes the trash, temp folders and downloaded modules,** and includes `settings.json` (it holds only the Claude path and the research switch today).
6. **Zip, not a folder copy,** so the result is one file that can be mailed or stored. `yazl` is the one new dependency.
7. **Low-disk thresholds 5 GB warning, 1 GB error** as constants; the render itself is not blocked.
8. **Sizes are computed on request, not indexed,** consistent with spec 006 decision 1.
9. **Module removal is permanent and has no undo,** because the files are re-downloadable and pinned.
10. **Required bundled modules (Hyperframes) cannot be removed;** the list shows them as "built in".
11. **A version set in the trash that conflicts with a newer version number cannot be restored,** it can only be emptied; this keeps the ADR 0010 numbering rule simple.

## Open questions

1. **Restoring a rolled-back version set** after new versions were made: refuse (recommended, decision 11) or renumber? Default: refuse.
2. **ADR 0009 "or move the whole data folder":** is export alone acceptable for v1? Default: yes (decision 4).
