# 0010. One generation, one output, many versions

Status: Accepted · Date: 2026-12-08 · Clarified 2026-12-08 (gallery detail) · **Superseded by 0023**

## Context

Users make a video or image through a chat. If one chat could drift into several different assets, history, storage and the AI's context would become unmanageable. Users also iterate, and sometimes want an earlier result back.

## Decision

1. **One generation holds one output.** Its **kind** (video, image, slider, PDF post) and its **destination preset** are chosen in the start dialog and are locked. To make a different kind, or the same thing for another destination, the user starts a new generation. Versions reference their generation, so allowing several outputs per generation later is a schema addition, not a rewrite.
2. **The start dialog lists every supported option**, grouped by kind: for example YouTube video, Short, Reel, poster, Instagram post, Instagram carousel, LinkedIn post, LinkedIn document (PDF). The chat then asks follow-up questions that depend on the choice, such as what a LinkedIn document needs versus an Instagram carousel.
3. **Every build or edit that changes the output creates a new version** (v1, v2, ...). A version stores the output files, the composition source, and a snapshot of the settings and brief used.
4. **The newest version is current.** The Gallery shows current versions. Opening an item in the Gallery shows its detail page: a preview of the current version, its settings, the list of previous versions, and a **Continue in chat** button that opens the generation's chat. The chat drawer lists the same versions. Any version can be opened and played. Previous versions are preview-only: edits always apply to the current version, so to change an older version the user rolls back to it first.
5. **Roll back.** The user picks an older version. It becomes current and all newer versions are deleted. Deleted versions go to the trash for the normal undo period (ADR 0009). The next change takes the number after the highest remaining version.
6. **Clear history.** On the Storage screen the user can delete every non-current version for selected generations, or for all of them. The current version and the chat stay. The dialog shows the space freed. This frees space for good and is not undoable once confirmed.

## Consequences

- The data model needs a version record per generation, and the Gallery and Storage screens both work from it.
- Version files are the biggest storage cost, which is why clearing history is a first-class action.
- The agent's context is simpler: one entity, one locked kind, a known list of versions.
- "Turn this Reel into a YouTube video" is not a feature of a generation. It is done by starting a new generation from a design brief (ADR 0014).
