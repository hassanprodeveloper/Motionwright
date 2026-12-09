# 0009. The user owns and manages all of their data

Status: Accepted · Date: 2026-12-08

## Context

Video work produces large files quickly. Without management the app would silently fill the user's disk, and users would feel locked in.

## Decision

Every user-created object supports create, read, update and delete: brand kits, collections, assets, generations and their outputs. The Gallery (see glossary) lists every output, including those inside collections.

The app also manages storage on the user's behalf:

- A Storage screen shows space used by outputs, assets, caches and downloaded models.
- Intermediate files (sentence audio clips, preview renders, caches) are cleaned up automatically after a generation succeeds, and the user can clear them manually.
- Deleting something that others depend on (for example a brand kit used by a collection) asks what should happen to the dependents first.
- Deletions go to a short-lived trash so they can be undone.
- Downloaded modules and models can be removed and reinstalled from the Storage screen.
- The user can export or move the whole data folder.

## Consequences

- Data model needs explicit ownership and dependency rules from the start.
- Storage management is a v1 slice, not an afterthought.
- The Gallery and history are the same feature, so deleting from one is deleting from the other.

## Note (spec 016, 2026-12-09)

Export is built: one `.zip` of the data folder (without trash, temp files and downloaded modules). "Move the data folder" is deferred, because it needs a configurable data path before the app is ready and a restart; export covers backup and migration. Trash items expire after 14 days.
