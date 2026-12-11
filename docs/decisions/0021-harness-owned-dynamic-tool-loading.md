# 0021. The harness owns dynamic tool loading

Status: Accepted · Date: 2026-12-11 · Research: `docs/research/tool-context-management.md`

## Context

Tool packs will grow to hundreds or thousands of tools. Loading every schema each turn costs ~74 tokens per tool and lowers selection accuracy past ~30–50 visible tools. Engines differ in native tool search, so relying on one engine's feature would break when switching.

## Decision

1. **Every tool has a manifest**: stable `<pack>_<verb>` name, semver version, schema hash, keyword-first summary (≤ 160 chars), example phrasings, `core` flag, `risk` (`local | network | publish`), `requires` (modules, credentials) and optional `deprecated` info.
2. **One in-memory catalog** indexes manifests (MiniSearch, MIT). Removed tools leave a **tombstone** that answers "removed; use X instead".
3. **Discovery tools owned by the harness:** `tools_find(query)` returns short cards (name, summary, availability); `tools_load(names)` adds tools to the session; `tools_run(name, input)` is a Zod-checked fallback dispatcher.
4. **Loading policy:** core tools (≤ 10) are always listed; a session starts with core + discovery tools only; loaded tools are stored in `session.state.loadedTools` and listed from the next turn. The MCP server rebuilds the list per turn: core + discovery + loaded.
5. **Cache safety:** the system prompt and core tool list never change within a session. Breaking schema changes get a new name; the old name stays one release as a deprecated alias, then becomes a tombstone.
6. **Skills:** each pack ships an internal skill (specialised guidance). The system prompt carries one line per available pack; full skill text is returned by `tools_load` with the pack's first tool load.
7. **Quality gate:** an offline search eval (≥ 100 creator requests → expected tool in top 5 for ≥ 90 %) runs in `pnpm check`.

## Consequences

- Same behaviour on every engine; `--tools ''` stays and ADR 0011's safeguards are unchanged.
- Each new tool must ship good summary text and eval phrasings or it will not be found.
- One extra model step when a needed tool is not yet loaded.
