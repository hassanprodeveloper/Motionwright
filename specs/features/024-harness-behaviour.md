---
id: 024
title: Harness behaviour (optional forms, prefill, steer and stop)
status: done # draft | approved | in-progress | done
---

## Goal

The chat behaves like an agent harness, not a form-gated chatbot: the agent fills forms from what it can find, a typed answer replaces a form, and a new message steers or queues behind the running turn.

## Problem (diagnosed from a real session)

Real transcript (generation 0c0f838b, data dir `motionwright/data/generations`): the user gave a GitHub URL and typed "extract the brand settings from kine app".

1. `read_site_brand` exists only in the brand kit session scope, so a generation can only `search_web`/`fetch_page`. Nothing can extract colours or fonts.
2. `ask_brand_basics` takes `{}`: the form is always empty, so the agent cannot prefill it after research.
3. The first (empty) submit was refused by the app ("main colour must look like #rrggbb") and the agent was not called; the form stayed open.
4. The user's free text was added to the chat but the open form stayed pending, and the agent got only the bare text, not a hint that a form was open. The agent called `ask_brand_basics` again (a second empty form) and told the user to fill it.
5. `send` throws while a turn runs; there is no steer or queue policy.

## Prior art

- Claude Agent SDK, "Send messages to a running agent" (code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode): a message sent during tool calls reaches Claude after they finish; `interrupt()` ends the response with `error_during_execution`, keeps the session, and later messages are then answered. Our CLI runs one process per turn (ADR 0004), so mid-turn injection is impossible: we use interrupt-then-resume for talk and queue for renders.
- Claude Agent SDK, "Handle approvals and user input": `AskUserQuestion` answers may be free text, and `response` carries a freeform reply that is not an answer to any single question. Model: a typed message is a valid answer to a pending question. Adopted.
- Brand extraction: reuse spec 012 `createSiteReader` (css-tree, linkedom, defuddle) unchanged. Licences already cleared in specs 011 and 012.

## Policies

- **Forms and choices are optional and never block.** A typed message marks open forms and choices `superseded` (patch event) and tells the agent which ones and their fields.
- **Send mode.** `chat:send` takes `mode`: `queue` (default) or `interrupt`. While the agent works, a queued message shows in the queue (events `queue`: queued, dequeued, cancelled, with the whole queue) and runs as the next turn when the current one ends; it becomes a transcript line only when delivered; the user can take it back (`chat:cancelQueued`). `interrupt` stops the running agent turn (and its draft render) and runs the message at once with the session resumed. During a stand-alone render (final export, voiceover refresh) `interrupt` falls back to queue: a chat line never kills a final export. Waiting messages are read together as one turn. Answers to blocks (forms, plans, choices) are refused while busy, as before.
- **Stop** cancels the turn and its render, drops waiting messages (reported as cancelled), closes every open streaming block, marks running tool calls failed, writes a `turn` block with state `stopped`, and goes idle.
- **Streaming.** Partial text, thinking and tool calls stream into blocks (shapes in `src/shared/blocks-stream.ts`); every block carries `at`; `status` events carry `activity` and the turn clock; a saved `turn` block records start, end and outcome.
- **Infer first.** `ask_brand_basics` takes `defaults` (only values with evidence: user text, site cues, or neutrals) and a `note`. `apply_brand` applies brand basics without any form. `read_site_brand` works in a generation for an address the user wrote or a search returned. A code host (github.com and similar) describes the host, not the app: the tool says so.
- **No re-asking.** `ask_brand_basics` refuses when a kit is attached; with a form already open it replaces it only when it brings defaults.

## Decision: keep our own CLI spawn, not the Agent SDK

Checked on CLI 2.1.339 with real runs (samples in `024-samples/`): `--include-partial-messages`, a kept-open stdin with a second `user` line and the `control_request` interrupt all work with the ADR 0011 flags. The Agent SDK (used by Orca) would spawn the same CLI, add a dependency and a second place for the isolation flags, and gain nothing we need. We keep `claude-cli.ts` plus a small parser. Not adopted yet: keeping stdin open for mid-turn injection and a soft `interrupt` (the process is killed on Stop; the session resumes by id, which was verified end to end).

## Acceptance criteria

- [x] Form block supports `defaultValue` (text, textarea), `note`, `superseded`; choices support `superseded` (additive, old chats still parse).
- [x] `ask_brand_basics` accepts validated `defaults` and `note`; invented colours or fonts are refused.
- [x] `apply_brand` attaches validated values; refused values name what is allowed.
- [x] `read_site_brand` is in the generation scope, gated, and warns for code hosts.
- [x] Free text supersedes open forms and choices (patch event) and the agent prompt lists what was superseded.
- [x] Text during a turn queues (default) or interrupts per the policy; Stop clears the queue; tests with the fake agent.
- [x] Partial text, thinking, tool calls, turn clock and block timestamps stream to the chat; Stop and failures close open blocks; parser tested on a real sample.
- [x] Locked fields and ADR 0011 tool restrictions unchanged.
- [x] `pnpm check` green; one real smoke run recorded (see DECISIONS-FOR-REVIEW).

## Design

- **Shared (additive):** `blocks.ts`, `agent-tools.ts`, `brand-session.ts` scope list.
- **Main:** `chat/service.ts` (inbox pump), `chat/supersede.ts`, `agent/tools.ts`, `brand/basics.ts`, `brand/evidence.ts`, `agent/system-prompt.ts`.
- **IPC:** no new channels. UI renders new fields from existing `block` and `patch` events.

## Out of scope

- Chat UI rendering (other worker), mid-turn injection into the CLI.

## Tasks

- [x] shared schemas
- [x] prefill, evidence gate, apply_brand
- [x] site brand tool in generation
- [x] supersede on free text
- [x] queue, interrupt, stop
- [x] streaming and timeline
- [x] prompt and docs
