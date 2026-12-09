---
id: 024
title: Harness behaviour (optional forms, prefill, steer and stop)
status: approved # draft | approved | in-progress | done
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

- **Forms and choices are optional and never block.** A text message with open forms or choices marks them `superseded` and tells the agent which ones and what fields they had.
- **Interrupt vs queue.** Text while the agent is only thinking, talking or researching: abort the turn and start a new one with the message (session resumed). Text while a render or export runs: save it now, run it as the next turn after the work ends (never kill a render for a chat line). Several waiting messages become one turn.
- **Stop** cancels the turn and the render, drops waiting messages, and goes idle; nothing half-written stays in the chat.
- **Infer first.** `ask_brand_basics` takes `defaults` (only values with evidence: user text, site cues, or neutrals), `note` (sources, confidence). `apply_brand` applies brand basics without any form. `read_site_brand` works in a generation for an address the user wrote or a search returned. A code host (github.com and similar) describes the host, not the project: the tool says so.
- **No re-asking.** `ask_brand_basics` refuses when a kit is attached; with a form already open it replaces it only when it brings defaults.

## Acceptance criteria

- [ ] Form block supports `defaultValue` (text, textarea), `note`, `superseded`; choices support `superseded` (additive, old chats still parse).
- [ ] `ask_brand_basics` accepts validated `defaults` and `note`; invented colours or fonts are refused.
- [ ] `apply_brand` attaches validated values; refused values name what is allowed.
- [ ] `read_site_brand` is in the generation scope, gated, and warns for code hosts.
- [ ] Free text supersedes open forms and choices (patch event) and the agent prompt lists what was superseded.
- [ ] Text during a turn interrupts or queues per the policy; Stop clears the queue; tests with the fake agent.
- [ ] Locked fields and ADR 0011 tool restrictions unchanged.
- [ ] `pnpm check` green; one real smoke run recorded.

## Design

- **Shared (additive):** `blocks.ts`, `agent-tools.ts`, `brand-session.ts` scope list.
- **Main:** `chat/service.ts` (inbox pump), `chat/supersede.ts`, `agent/tools.ts`, `brand/basics.ts`, `brand/evidence.ts`, `agent/system-prompt.ts`.
- **IPC:** no new channels. UI renders new fields from existing `block` and `patch` events.

## Out of scope

- Chat UI rendering (other worker), mid-turn injection into the CLI.

## Tasks

- [ ] shared schemas
- [ ] prefill, evidence gate, apply_brand
- [ ] site brand tool in generation
- [ ] supersede on free text
- [ ] steer, queue, stop
- [ ] prompt and docs
