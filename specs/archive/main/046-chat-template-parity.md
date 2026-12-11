---
id: 046
title: Chat parity with the ai-chat template (user messages right, notices, artifact card, panel header)
status: done # draft | approved | in-progress | done
---

## Goal

The generation chat looks and behaves like the Astryx `ai-chat` page template as the owner's reference screenshot shows it: user messages on the right with a time and a Delivered line, small centred notices, a clickable artifact card that opens the side panel, a panel header with title, kind, version menu, copy and close, and a composer with its actions on top.

## Prior art (ADR 0018)

`pnpm exec astryx template ai-chat` (MIT, Copyright Meta Platforms): `ChatMessage sender="user"`, `ChatMessageMetadata status="delivered"`, `ChatSystemMessage`, `ClickableCard` artifact card, `Toolbar` panel header with a version dropdown, `ChatComposer headerActions`. Adopted whole; demo data, StyleX and heroicons dropped.

## Decisions

- **Supersedes** the spec 043/044 decision "user messages stay on the left": the `style` override in `UserRow` is gone, the template's right-aligned bubble is used (recorded in `docs/DECISIONS-FOR-REVIEW.md`).
- `userMessageNote` returns `sent` (newest message, Claude has not answered), `delivered` (newest, answered or idle) or nothing for older messages.
- `version-note` blocks become `notice` rows (`ChatSystemMessage`) between messages instead of a card inside the turn.
- `CreatedRow` is a `ClickableCard` with a chevron; it opens the panel (or the Drawer on narrow windows) on its version. The shown version lives in `ChatPage` so the panel header menu and the card share it.
- Panel header: generation title, "Video · Updated <time>", version menu, copy design (icon), close. The name label above the assistant avatar is dropped (the template has none).
- Composer: attach menu moves to `headerActions` (top row, next to the brief chip).

## Acceptance criteria

- [x] User messages sit right, with a time; the newest shows Sent or Delivered.
- [x] A version note is a centred notice line.
- [x] The artifact card opens the preview on its version.
- [x] Panel header shows title, kind and update time, a version menu, copy and close.
- [x] Streaming, queue, attachments, questions, forms, Stop unchanged; `pnpm check` green; verified in the running app.

## Out of scope

Share action, `@` mention button, Ask/Edit mode menu (the app has no mentions, share target or modes), a document icon (the Astryx core icon set has none).

## Tasks

- [x] spec
- [x] status and notice logic (tests first)
- [x] user row, notice row, artifact card
- [x] panel header, composer top actions
- [x] verify in the app, mark done
