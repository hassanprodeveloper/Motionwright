---
id: 027
title: Agent questions card (recommended options, stepper, auto-submit)
status: done # draft | approved | in-progress | done
---

## Goal

Whenever the agent asks the user something, the question comes as one card with recommended options, an always-available "Something else" answer, a one-at-a-time stepper for several questions, and automatic submission after the last answer.

## Prior art (ADR 0018)

- **Claude Code `AskUserQuestion` (official docs, fetched: code.claude.com/docs/en/agent-sdk/user-input):** 1-4 questions per call, 2-4 options each, `header` (short chip label, max 12 characters), `question`, `multiSelect`, options with `label` and `description`; the host adds an "Other" free-text choice and returns `answers` keyed by question, free text replacing the option label. Adopted: the limits, `header`, `multiSelect`, the free-text escape, the answers shape. Recommended-first is Claude Code's own convention for option order; we make it explicit (`recommended` plus `reason`, badge).
- **Astryx (MIT, dependency):** `SelectableCard`, `Badge`, `TextInput`, `Button`, `Card` (via `CardShell`). Nothing new added.
- **Considered, not adopted:** assistant-ui and shadcn ai-elements question components (own runtimes and design language; Astryx has the parts).

## User stories

- As a user, I see the agent's best suggestion first, with a reason, and can accept it in one click.
- As a user, I can always type my own answer.
- As a user answering several questions, I see one at a time ("Question 2 of 4"), can go back and change an answer, and need no final Continue click.
- As a user, I can ignore the card and type in the message box; the agent gets my text (spec 024).

## Acceptance criteria

- [x] `questions` block (Zod): `{id, title?, questions[1-4], answers?, error?, superseded?}`; question `{id, header<=12, question, multiSelect?, options[2-4], allowOther=true, placeholder?}`; option `{id, label, description?, recommended?, reason?}`.
- [x] Tool `ask_questions` refuses: duplicate question or option ids, more than one recommended per question, a recommended option that is not first, a recommended option without a `reason`, and opening while another `questions` card is still open. Locked fields and ADR 0011 are unchanged (the tool only draws a card).
- [x] User message `{kind:'questions', questionsId, answers:[{questionId, optionIds, other?}]}`; main validates it against the block (every question answered, known option ids, one pick for single-select) and on a bad one patches `error` and does not run the agent.
- [x] The agent receives a readable list plus the same answers as JSON; the card collapses to a Q -> A summary ("Answered"), or "Answered in chat" when the user typed (supersede, spec 024).
- [x] UI: recommended option first with a "Recommended" badge and its reason; "Something else" row with a text field; step indicator ("Question 2 of 4", dots), Back, answered steps editable; single-select click and free-text Enter answer and advance; the last answer submits; multi-select has Next / Done; keys 1-5 pick, Enter, Left/Right.
- [x] Pending, answering (sending), submitted, superseded and error states; works as a streamed block and with the queue.
- [x] `show_choices` is no longer offered in a generation (kept for old chats and brand kit sessions); prompts tell the agent to batch up to 4 independent questions, always recommend, infer first.
- [x] Verified in the running app (replay fixture and one real Claude turn).

## Design

- **Which is which:** `ask_questions` = pick-style questions (a decision with a few options: hooks, titles, style direction, destination details). `show_form` / `ask_brand_basics` / the start form stay forms: many free fields at once (colours, fonts, tone, text, toggles).
- **UI:** `components/blocks/QuestionsBlock.tsx` (card), `QuestionStep.tsx` (one question), `lib/questions-view.ts` (pure state: steps, answers, auto-advance, summary, keys).
- **Logic:** `src/shared/questions.ts` (schemas, `validateAnswers`, `answersText`); tool in `src/main/agent/tools-questions.ts`; apply in `chat/apply.ts`; prompt in `chat/prompt.ts`; supersede in `chat/supersede.ts`.
- **IPC:** no new channel; `UserMessage` gains kind `questions` (additive), blocks gain `questions`.
- **Data:** persisted in `chat.ndjson` like other blocks; answers via the existing patch event.

## Out of scope

- Brand kit session chat (keeps `show_choices`), option previews, ranking questions.

## Tasks

- [x] Shared schemas and validation (tests first)
- [x] Block, user message, supersede, apply, prompt
- [x] `ask_questions` tool, scope and prompt guidance
- [x] Renderer view logic, card and stepper
- [x] Verify in the app; docs

## Open questions

- None.

## Verification

Verified in the running app over CDP (dark theme, fresh data dir): replay fixture card (recommended badge and reason, "Something else" text with Enter, multi-select cards with Done, dots, Back); a real Claude turn from a vague prompt produced a 4-question card (plus an optional brand form in the same turn); key 1 picked and advanced, a radio click advanced, Back kept the earlier answer and showed Next, the last pick auto-submitted, the card collapsed to Goal / Opening hook / Music / Captions rows and the agent continued with a plan. A second real turn: a typed message turned the open card into "Answered in chat" and the agent used the text. Not verified: light theme, narrow window, multi-select Done against a real turn (replay only), Windows. Known limit: in-progress choices live in the card, so leaving the chat and coming back restarts it at question 1 (nothing was sent).
