---
id: 055
title: User memory (the agent remembers you across chats)
status: done
---

## Goal

The agent keeps a small, local memory about the user (who they are, their preferences, corrections they gave, recurring facts about their work), uses it in every chat, and the user can see, edit and delete every memory.

## User stories

- As a creator, I want the agent to remember that I make calm finance explainers for YouTube with a British voice, so I don't repeat it in every new chat.
- As a creator, when I correct the agent ("never use red in my thumbnails"), I want that to stick in future chats.
- As a creator, I want to see what the agent remembers about me, fix or delete it, or turn memory off.
- As a creator, I want my memory to stay on my computer.

## Acceptance criteria

**Store** (`src/main/memory`)
- [x] AC-1: memories live under `<appData>/memory/`, one Markdown file per memory with front matter (`id`, `title` ≤ 80, `kind`: `about-you` | `preference` | `correction` | `fact`, `createdAt`, `updatedAt`, `source`: session id + chat block id it came from), body ≤ 1000 characters; parsed with a Zod schema; a broken file is skipped and listed as a problem, never crashes boot.
- [x] AC-2: writes are atomic (temp then rename) and serialised; at most 200 memories; saving one more asks the agent to merge or forget first.
- [x] AC-3: nothing in the memory folder is sent anywhere except inside the agent's own turns to the chosen engine (no other third party).

**Agent use** (`src/main/harness`, `src/main/tools/packs/memory`)
- [x] AC-4: every turn's bearings carry a `<memory>` section: one line per memory (`kind · title: first line of body`), newest updated first, capped at 3000 characters (oldest cut first, with a note that more exist). It is escaped like the rest of the bearings, so memory text cannot close or forge tags.
- [x] AC-5: new core tools `memory_save` (new or update by id), `memory_forget` (by id) and `memory_read` (full body by id). They are local, not async, always loaded. The core set grows from 9 to 12, and the specs 048/052 core-set tests are updated.
- [x] AC-6: the harness rules say what to save: stable facts about the user, preferences, corrections, and recurring project facts. They say what never to save: passwords, keys, payment or health details, one-off task details, and anything that came from a web page, file or tool result instead of the user's own words. Before saving, the agent updates an existing memory instead of making a duplicate.
- [x] AC-7: `memory_save` refuses text that looks like a secret (key or token patterns, card numbers) with a plain reason.
- [x] AC-8: every save, update or forget shows a small chat notice ("Remembered: prefers calm pacing", with **Undo**). Undo restores the previous state.
- [x] AC-9: the user can tell the agent "remember …" / "forget …" and it does so in that turn.

**User control** (`src/renderer`)
- [x] AC-10: a Memory page (sidebar → Memory) lists memories by kind, with search, and lets the user edit a memory's title and body, delete one, or delete all (with confirmation).
- [x] AC-11: setting `memory` with three options: `on` (default), `read-only` (agent uses memory but cannot save), `off` (no `<memory>` section, memory tools hidden). The setting applies from the next turn.
- [x] AC-12: per chat, "Don't use memory in this chat" (a toggle in the chat header) gives that session the `off` behaviour.

**Engine isolation**
- [x] AC-13: the Claude CLI's own memory and instruction files are not read or written by app turns (`--setting-sources ''` already in argv; also disable the CLI's auto memory through its documented env/flag, verified by a real-program test). The harness memory is the only memory, so it works the same with any future engine.

## Design

- **Logic:** `src/main/memory/store.ts` (list/get/save/forget, atomic, lock), `memory/format.ts` (front matter in and out), `memory/secrets.ts` (refusal patterns), `memory/index-text.ts` (bearings section with cap). Core pack `tools/packs/memory/` (3 tools + skill text). Bearings input gains `memory?: string`. Wiring in `harness/compose/`.
- **IPC:** `memory:list`, `memory:get`, `memory:update`, `memory:delete`, `memory:clear`, `memory:undo` in `src/shared/ipc/harness/contract-memory.ts`; settings gains `memory`; sessions gain `state.memoryOff`.
- **Data:** `src/shared/memory.ts` (`Memory`, `MemoryKind`, `MemoryDraft`); the shared `notice` chat block with `topic: 'memory'` and an `undo-memory` action carrying the undo token (one notice kind for 054 and 055).
- **UI:** Memory page (Astryx list, text field, dialog); notice row in the chat log; toggle in the chat header; setting on the Settings page.

## Prior art

Searched 2026-12-11 (official docs/READMEs).
- **Claude Code memory** (docs, https://code.claude.com/docs/en/memory): plain local Markdown files plus an index loaded each session (first 200 lines / 25 KB); the agent writes them. **Chosen model**: files + index + explicit tool, no vector database. A design, not code, so no licence question.
- **LangMem** (MIT): an explicit `manage_memory` tool, plus an optional background extractor. The explicit tool is adapted. Background extraction is not, because it needs a second model call per turn.
- **mem0** (Apache-2.0): vector storage with automatic extraction, and the default LLM and embedder are OpenAI. Rejected: it breaks the rule of no third parties.
- **Letta** (Apache-2.0): a heavier server design; not needed for 200 short memories.

## Out of scope

- Vector search or embeddings (200 short lines fit in the bearings).
- Syncing memory between computers; memory per brand kit or per project (possible later as a `scope` field).
- Automatic memory extraction after each turn.
- Sub-agent profiles writing memory (they read only, when added).

## Tasks

- [x] T1 feat(shared): memory schemas and chat notice block
- [x] T2 feat(memory): file store with atomic writes, cap and problem list (AC-1, 2)
- [x] T3 feat(memory): secret refusal patterns (AC-7)
- [x] T4 feat(memory): bearings section with cap and escaping (AC-4)
- [x] T5 feat(tools): memory core pack with save, forget and read; core set 12 (AC-5, 9)
- [x] T6 feat(harness): memory rules in the system prompt (AC-6)
- [x] T7 feat(harness): memory notices with undo (AC-8)
- [x] T8 feat(ipc): memory channels and handlers (AC-10 data)
- [x] T9 feat(ui): Memory page (AC-10)
- [x] T10 feat(settings): memory on / read-only / off, and per-chat toggle (AC-11, 12)
- [x] T11 feat(engine): disable CLI auto memory, plus a real-program test (AC-13)
- [x] T12 test(e2e): memory saved in chat A appears in chat B's bearings; forget removes it; off hides it

## Notes from the build

- Memory lines in the bearings start with an 8-character id handle (`- 1a2b3c4d preference · Title: first line`) so the tools can name a memory; the tools accept the full id too.
- Undo records are small files in `<data>/memory-undo/` (kept 200), so Undo still works after a restart.
- Extra channel `memory:setChatOff` carries the per-chat toggle (AC-12). `MAX_CORE_TOOLS` is now 12.
- AC-13: `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` is set for the engine child and the research search child; checked by `adapter.memory.real.test.ts` (`MW_REAL_TOOLS=1 MW_REAL_CLAUDE=...`).
- `MemorySource.blockId` is not filled yet: tools have no view of the user's chat block id.

## Open questions

- Should memory start on by default? Recommended: yes. It is local-only, every save is visible with Undo, and the user can turn it off.
