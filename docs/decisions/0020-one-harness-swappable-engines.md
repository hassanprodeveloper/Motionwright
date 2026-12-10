# 0020. One harness, swappable engines

Status: Accepted · Date: 2026-12-11 · Amends 0004, 0011 · Research: `docs/research/harness-oss-architectures.md`

## Context

The app had several agent flows (generation chat, brand-kit chat) with a `ToolScope` switch and per-flow prompts. The product is now a general harness for creators: one chat that discusses what the user wants and calls tools for video, images, logos, brand kits and audio. More engines (Codex, Gemini CLI, DeepSeek-style APIs) will follow.

## Decision

1. **One harness, one agent.** There is one system prompt and one tool vocabulary (served from the catalog, ADR 0021). `ToolScope`, the brand-session agent and per-flow prompts are removed.
2. **The harness owns product logic; the engine only runs a turn.** Sessions, tools, tool loading, jobs, verify loops, brand rules and the per-turn "bearings" block live in the harness. An `Engine` port runs or resumes a turn, streams normalised events and connects to the harness MCP server. No engine-specific code outside `src/main/engine/<id>/`.
3. **First engine: the Claude Code CLI** (ADR 0004), driven with `-p --input-format stream-json --output-format stream-json`, `--tools ''`, `--strict-mcp-config` and only `mcp__motionwright__*` allowed. The proprietary Claude Agent SDK is not used.
4. **Later engines** come through an ACP adapter (`@agentclientprotocol/sdk`, Apache-2.0) or a raw-API adapter. Not built now.
5. **Concurrency:** many sessions may exist; at most `maxConcurrentTurns` (default 3, a setting) run at once. Extra turns wait in a FIFO.

## Consequences

- One code path for every content type; adding a content type means adding a tool pack, not a flow.
- The engine contract suite (fake engine + Claude adapter) is the gate for any new engine.
- Engine-native features (Claude's ToolSearch, compaction) are not relied on for product behaviour.
