---
id: 031
title: Home landing (ai-chat-landing template)
status: superseded # replaced by the "New with Agent" sidebar dialog; Home keeps the dashboard only
---

## Goal

Home opens as the landing: a centred prompt box, a kind toggle (Video, Image, Carousel, PDF) and destination cards. One gesture picks a destination and, optionally, sends a first message. The dashboard sections below (KPIs, Continue, Collections, Needs attention) are unchanged.

## Prior art

- Template `ai-chat-landing` (Astryx 0.7.19 page templates, MIT, Meta Platforms; ADR 0018). Taken: greeting + display heading, `ChatComposer` + `ChatComposerInput`, `ToggleButtonGroup` of categories, `Grid` of `ClickableCard` suggestions, 720px column. Not taken: mention/command triggers, dictation, mode menus, demo attachments (the attach affordance is left to spec 026).
- Replaces `home/StartCard` and its `startTiles`.

## Acceptance criteria

- [x] Kind toggle with Video, Image, Carousel, PDF; cards list that kind's destinations with size and length.
- [x] The destination is chosen up front (no default) and is fixed once started; Start is disabled until one is picked.
- [x] The first message is optional; with one, the generation is created, the message queued, and the chat opens.
- [x] "More options" opens the existing `StartDialog` (collection, design brief) unchanged.
- [x] KPIs, Continue, Collections and Needs attention still render.
- [x] Verified in the real app (landing, picked, real first message through to the chat, narrow).

## Design

`lib/landing-view.ts` (pure: `kindToggles`, `destinationCards`, `startPlan`, tested), `components/home/HomeLanding.tsx`, `HomePage.tsx` wiring (`generations:create` then `chat:send`). No IPC change.

## Out of scope

Attachments in the landing composer (spec 026), dictation, suggestion prompts.
