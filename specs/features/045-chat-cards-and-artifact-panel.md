---
id: 045
title: Chat cards restyle and artifact side panel (ai-chat template, part C)
status: done # draft | approved | in-progress | done
---

## Goal

The in-chat cards share the template's design language, and the chat page gets the template's resizable right-hand panel showing the live preview, the versions and the design brief next to the conversation.

## Prior art (ADR 0018)

Astryx page template `ai-chat` (MIT, Copyright Meta Platforms): the artifact card (muted `Card`, semibold label, kind under it, status at the end) and the artifact panel (`Toolbar` with title and close, content scrolling under it, `useResizable` handle). Dropped: demo data, StyleX, heroicons.

## Decisions

- `CardShell` is the one frame: muted `Card`, label with kind under it, `StatusDot` plus label at the end, inline actions. All block cards (brief, plan, questions, render, result, error, version note, research) use it, so no per-card styling was needed. Behaviour (locked fields, auto-submit stepper, supersede, streaming, prefilled defaults) is untouched.
- The panel reuses `ArtifactBody` (player, versions, design brief), extracted from the old `VersionDrawer`; `selectedVersion` moved into `lib/versions-view.ts`. `GalleryDetail` was not refactored (out of scope, other pages stay untouched).
- Below 1180px wide the panel is hidden and "vN · Versions" opens the same body in the existing `Drawer`. On wide windows it is open by default and the same button toggles it.
- Core icon `viewColumns` marks the panel (the icon set has no "play").

## Acceptance criteria

- [x] Cards look like one family with the template (header, status dot, muted surface) and keep their behaviour.
- [x] Panel on wide windows shows preview, versions, design brief; resizable; closable.
- [x] Narrow windows: no panel, the versions button opens the Drawer.
- [x] `pnpm check` green; verified in the running app.

## Design

`ChatPage` decides panel or Drawer (`useMediaQuery`), `ChatBody` lays out transcript and panel, `ArtifactPanel` (toolbar, resize), `ArtifactBody`, `BriefSection`. No IPC or data change.

## Out of scope

Gallery detail, other pages, a new preview kind.

## Tasks

- [x] spec
- [x] CardShell restyle
- [x] extract ArtifactBody, panel, Drawer fallback
- [x] verify in the app, mark done

## Open questions

- None.

## Verification

Real app (Electron dev build over CDP, scratch copy of the data dir, replay fixture `mw-chat-replay`): at 1280 wide the panel shows the player, the version list (Final, Current), Refresh voiceover, the collapsed design brief and the settings; cards (Brief, Plan, Render) show the new header and status dot; at 600x800 and 1000x500 the panel is hidden and the chat fills the width. Not exercised: dragging the resize handle, the Drawer fallback opened by hand, a real Claude turn (replay only), the light theme.
