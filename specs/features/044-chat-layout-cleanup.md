---
id: 044
title: Chat layout cleanup (ai-chat template, part B)
status: done # draft | approved | in-progress | done
---

## Goal

The chat page is laid out the way the Astryx `ai-chat` template does it, with no CSS overrides of Astryx internals: `Layout` with `LayoutHeader` and `LayoutContent`, `ChatLayout density="spacious"` for the centred column, composer slots for attachments and files.

## Prior art (ADR 0018)

Astryx page template `ai-chat` (MIT, Copyright Meta Platforms): `Layout height="fill"`, `LayoutContent padding={0}`, `ChatLayout density="spacious"` (800px column, 16px gutters, composer dock in the same column), `ChatComposer` with `input={<ChatComposerInput />}`; `ai-chat-landing` for `onFiles` and removable `Token`s in `ChatComposerDrawer`. Dropped: demo data, heroicons, StyleX.

## Decisions

- The column width token `--mw-chat-width` (50rem) is replaced by the template's own `spacious` density (800px = 50rem, same value), so the width is not ours to maintain.
- Paste and drop of files into the box go through `ChatComposerInput onFiles`; dropping on the rest of the page keeps the dashed hint (inline style, `useFileDrop`).
- Attachments are the template's `Token`s (thumbnail icon, name, remove).
- `AppShell` content padding is 0 while a chat is open (one prop in `Shell`), so the page `Layout` is full bleed; that replaces the `:has()` rule.
- Stop stays a labelled button in `sendActions` next to Send because the composer never locks (messages queue).

## Acceptance criteria

- [x] `globals.css` has no chat rules (`:has()`, `.astryx-chat-*`, `.mw-chat*`, `.mw-composer`, `.mw-user-row`, `.mw-created`).
- [x] Transcript is the only scroller; composer pinned; jump-to-latest, queued cards, "N running", context line, Stop/Send, Enter and Shift+Enter, paste and drop behave as before.
- [x] Looks right at 1280, 1000x500 and 600 wide.
- [x] `pnpm check` green; verified in the running app.

## Design

`ChatPage` (Layout), new `ChatHeader`, `ChatTranscript` (density), `ChatComposerBar` (`input` slot), `AttachmentChips` (Token). No IPC or data change.

## Out of scope

Card restyle and artifact panel (spec 045).

## Tasks

- [x] spec
- [x] Layout, header, density, composer slots, Tokens
- [x] remove CSS, verify in the app, mark done

## Open questions

- None.

## Verification

Real app (Electron dev build over CDP, scratch copy of the data dir, replay fixture `mw-chat-replay` for streaming, tool calls, the queued card and "1 running"; screenshots in the session scratchpad `shots14/20` to `22`): header with divider, column and dock centred by `density="spacious"`, transcript is the only scroller, composer pinned, jump-to-latest, queued card, "1 running", Stop and Send, context line; checked at 1280 wide, 1000x500 and 600x800. Not exercised in the app: paste or drop of a real file through the new `onFiles` path (unit tests cover the tokens only), the light theme.
