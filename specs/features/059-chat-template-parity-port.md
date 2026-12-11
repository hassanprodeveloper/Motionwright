---
id: 059
title: Port chat template parity to the harness chat
status: done
---

## Goal

The harness chat looks and behaves like the Astryx `ai-chat` page template, as merged on `main` (archived spec `specs/archive/main/046-chat-template-parity.md`), and the composer's attach action sits where main put it (archive 050).

## Acceptance criteria

- [x] AC-1: user messages sit on the right with their time; the newest user message shows Sent (accepted) or Delivered (the agent's turn started).
- [x] AC-2: harness `note` and `notice` blocks show as small centred notice lines (notices keep their action button: Cancel, Undo).
- [x] AC-3: an `output` block shows as a clickable artifact card (thumbnail or kind icon, title, version) that opens the side preview panel on that exact version.
- [x] AC-4: the preview panel header shows title, kind and update time, a version menu (switch version; rollback stays in the output page), copy (copies the file path or text) and close.
- [x] AC-5: composer actions (attach, research switch, element mention) sit on top of the composer as in the template; attach is a plus button.
- [x] AC-6: streaming, queued messages, attachments, @-mentions, question cards, confirm cards, pause button and Stop behave as before; existing chat tests pass; new view-model tests for AC-1..5.

## Design

- **UI:** `components/chat/{UserMessageRow,NoticeRow,ArtifactCard,PreviewPanelHeader}.tsx`, `lib/chat/message-status.ts` (Sent/Delivered from chat state), Astryx components per `docs/UI-ASTRYX.md` (port the look from `origin/main:src/renderer/src/components/blocks/**` and `.../generation/**`, not its old data model).
- **Data/IPC:** none new; outputs via existing `outputs:get`.

## Prior art

Our own code on `origin/main` (spec 046 there), built from the Astryx `ai-chat` template.

## Out of scope

Research switch in the composer: the harness has no research toggle channel yet, so only attach and the element menu sit on top (AC-5).


Share action, Ask/Edit mode menu (as on main).

## Tasks

- [x] T1 feat(ui): message status and user message row (AC-1)
- [x] T2 feat(ui): centred notice rows (AC-2)
- [x] T3 feat(ui): artifact card and preview panel on a version (AC-3)
- [x] T4 feat(ui): preview panel header with version menu, copy, close (AC-4)
- [x] T5 feat(ui): composer top actions with plus attach (AC-5, 6)
