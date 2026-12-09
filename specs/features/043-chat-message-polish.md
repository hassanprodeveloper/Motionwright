---
id: 043
title: Chat message polish (ai-chat template, part A)
status: done # draft | approved | in-progress | done
---

## Goal

The transcript uses the Astryx `ai-chat` template's own message primitives, with no look-alike hacks: real `sender="user"` messages, `ChatToolCalls` for every step Claude takes (tools, thinking, web research), template-style message metadata and actions.

## Prior art (ADR 0018)

Astryx page template `ai-chat` (`pnpm exec astryx template ai-chat <path>`, MIT, Copyright Meta Platforms; same licence as the dependency). Taken: `ChatMessage sender="user"` with `ChatMessageBubble` and `ChatMessageMetadata`, `ChatToolCalls` (collapsible group, status icon, duration, expandable `resultDetail`), `ChatSystemMessage`, copy action under the assistant message. Dropped: demo fixtures, `@heroicons/react` (core icon names instead), StyleX. No reasoning component exists in Astryx (`astryx search`), so streaming thinking is a `ChatToolCalls` row named Thinking whose `resultDetail` is the streamed text.

## Decisions

- **User alignment.** The template's native user message is right-aligned (`row-reverse`, `flex-end`). The owner asked (spec 025) for user messages on the left of the centred column. Kept through the `style` prop of `ChatMessage` (`width: fit-content`, `flex-direction: row`), not through CSS selectors; recorded in DECISIONS-FOR-REVIEW.
- **One steps list.** A turn's thinking, tool calls and web research are one `ChatToolCalls` group (live: expanded while Claude works; after: inside the "Worked for Xs" disclosure). Our own `ToolBlock`, `ThinkingBlock` and the research row are removed; the research privacy notice stays a card.
- **Timestamps** only when the block carries a real time (spec 025 rule).

## Acceptance criteria

- [x] Pure `stepCalls` maps thinking, tool-call and research blocks to `ChatToolCalls` items (name, target, status, duration, detail, error), tested.
- [x] User messages are `ChatMessage sender="user"` and stay on the left of the column; `.mw-user-row` is deleted.
- [x] Steps render through `ChatToolCalls`; failed shows the error state; results and streamed thinking open inline.
- [x] "Worked for Xs" and the live activity line use the same primitives (`ChatToolCalls` group).
- [x] Copy action under the answer; time only when real.
- [x] `pnpm check` green; verified in the running app.

## Design

- **Logic:** `lib/step-calls.ts` (pure). **UI:** `blocks/StepCalls.tsx`, `ChatRow`, `TurnActivity`, `TurnView`. **IPC/data:** none.

## Out of scope

Layout and composer (spec 044), card restyle and side panel (spec 045).

## Tasks

- [x] spec
- [x] step-calls mapping (tests first)
- [x] user sender
- [x] ChatToolCalls for steps, remove ToolBlock/ThinkingBlock
- [x] verify in the app, mark done

## Open questions

- None.

## Verification

Real app (replay of streaming, tool calls, queue; 1280, 1000x500, 600 wide). Not exercised: copy button click, light theme.
