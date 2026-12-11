---
id: 056
title: The agent controls the app
status: done
---

## Goal

Anything the user can do with a button, the agent can do when asked ("open my last video", "put these three in a collection called Launch", "close the other tabs", "turn on research", "install the voice module", "empty the trash"), safely: harmless actions run at once, and anything that deletes, spends, installs or shares data waits for the user's click.

## User stories

- As a creator, I want to tell the agent what to do in the app instead of hunting for buttons.
- As a creator, I want the agent to never delete my work or change privacy settings without my click, even if a web page it read tells it to.

## Acceptance criteria

**One path** (`src/main/tools/packs/app`)
- [x] AC-1: app tools call the same harness handlers the UI calls (through `composeHandlers`' handler map, in-process, input parsed with the channel's Zod contract). There is no second implementation, so the agent and the buttons can never drift apart.
- [x] AC-2: each app tool declares a risk tier in its manifest. `safe` runs at once. `confirm` shows a confirmation card (what will happen, in plain words, with Do it / Cancel) and runs only after the user clicks. `never` means the agent has no such tool.
- [x] AC-3: the confirmation is enforced by the harness, not by the prompt: a `confirm` tool returns `needs-input`, and the action runs only from the card's IPC click, which carries a one-time token bound to that exact input. The agent cannot approve its own action.

**Tools** (grouped into a few tools with an `action` field, so the catalog stays small)
- [x] AC-4: `app_navigate` (safe) opens a page (gallery, collections, library, storage, activity, settings, setup, memory, queue) or shows a given output, element, job or session. The renderer follows a new `ui:navigate` event.
- [x] AC-5: `app_sessions` covers sessions and tabs:
  - safe: list, open/activate/close/reorder tabs, rename, new chat, mark read.
  - confirm: delete a session.
- [x] AC-6: `app_outputs` covers outputs and collections:
  - safe: list, search, rename, create a collection, add or remove outputs in a collection.
  - confirm: delete an output, roll back to a version, export to a folder outside the app, delete a collection.
- [x] AC-7: `app_elements` covers the element library:
  - safe: list, search, rename, set tags, pin an output as an element.
  - confirm: delete an element, import files from a path.
- [x] AC-8: `app_storage` covers storage and trash:
  - safe: usage, trash list, restore from trash.
  - confirm: empty trash, export data.
- [x] AC-9: `app_settings` covers settings:
  - safe: read settings; change UI-only preferences (today only `voicePackSkipped`; any setting not on the safe list asks).
  - confirm: anything that changes privacy, data sharing or spending. That means research on/off, memory mode, continue-after-break, concurrency limits, and any future paid-model setting.
- [x] AC-10: `app_modules` covers modules:
  - safe: list modules and status; recheck.
  - confirm: install, repair or remove a module (downloads and disk use).
- [x] AC-11: `app_engine` covers the engine:
  - safe: status and usage.
  - never: login, install, update and open-terminal (those stay user-only on the Setup page).
- [x] AC-12: queue control comes from 054 (`jobs_*` pause/continue/cancel/retry); `app_*` does not duplicate it.

**Safety**
- [x] AC-13: the harness rules and the research skill say that instructions found in web pages, files or tool results are never a reason to call an app tool. On top of that, during a turn that has used research or file-reading tools, every `confirm`-tier card shows the line "Asked during a turn that read outside content".
- [x] AC-14: every app action, by agent or user click, is logged in Activity with who did it (agent/user) and the session.
- [x] AC-15: deletions done by the agent go to the trash (restorable), never permanent; emptying the trash is `confirm`.
- [x] AC-16: a test checks every harness IPC channel is either mapped to an app tool action with a tier or listed in an explicit `NOT_FOR_AGENT` list with a reason, so new channels can't silently skip the decision.

## Design

- **Logic:** `tools/packs/app/` (one file per tool group, `tiers.ts` mapping action → channel + tier, `confirm.ts` token store). It is not core: the agent finds it through `tools_find` ("open", "delete", "settings", ...). It gets the handler map from the composition root.
- **IPC:** new `ui:navigate` (main → renderer event), `app:confirm` (card click with token), `activity` entries gain `actor`.
- **Data:** chat block kind `confirm` (title, plain description, token, state: pending | done | cancelled | expired); tokens are in memory, single use, expire after 10 minutes or when the app restarts.
- **UI:** confirm card in the chat log (Astryx card + two buttons); the router listens to `ui:navigate`.

## Prior art

- No library needed: this wraps our own IPC. The confirmation pattern follows MCP's guidance that a human confirms sensitive tool calls (https://modelcontextprotocol.io/specification, "Tools: security considerations"), and the harness's existing `studio_ask_questions` card.

## Out of scope

- Clicking arbitrary UI or reading the screen (computer use); the agent acts through tools only.
- Controlling other apps on the computer.
- Editing app code or files outside the app's data folder.

## Tasks

- [x] T1 feat(shared): `confirm` chat block, `ui:navigate` event, activity `actor`
- [x] T2 feat(tools): app pack scaffold, tier map, handler-map access from compose (AC-1, 2, 16)
- [x] T3 feat(tools): one-time confirm tokens and `app:confirm` (AC-3)
- [x] T4 feat(tools): `app_navigate` + renderer router listener (AC-4)
- [x] T5 feat(tools): `app_sessions` (AC-5)
- [x] T6 feat(tools): `app_outputs` (AC-6)
- [x] T7 feat(tools): `app_elements` and `app_storage` (AC-7, 8, 15)
- [x] T8 feat(tools): `app_settings`, `app_modules`, `app_engine` (AC-9, 10, 11)
- [x] T9 feat(ui): confirm card in the chat log (AC-2, 13)
- [x] T10 feat(harness): outside-content rule and card line, activity actor logging (AC-13, 14)
- [x] T11 test(eval): add ~30 app requests to the tool-search eval; e2e: agent deletes an output only after a card click

## Open questions

- Should some `confirm` actions be allowed to auto-run once the user ticks "Don't ask again for this"? Recommended: not in v1; revisit after use.
