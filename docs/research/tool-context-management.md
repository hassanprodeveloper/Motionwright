# Tool context management for a growing tool catalog (checked 2026-12-10)

Question: tool packs will grow from about 30 tools today to hundreds, maybe 1000+. Tools get added, removed and updated over time. How do we keep tool schemas out of each session's context, start a session with a few tools, and load more when the conversation needs them? It has to work with the Claude CLI now and with Codex, Gemini and DeepSeek-style engines later.

Licence rule (ADR 0005/0015): we reuse only MIT or Apache-2.0 code. AGPL and GPL projects are for ideas only.

## 1. What our harness does today (from the code)

- Each turn spawns `claude -p --resume <id>` with a fresh per-turn HTTP MCP server (`src/main/agent/mcp-server.ts`). The server is stateless (`sessionIdGenerator: undefined`, JSON responses), so it cannot push notifications.
- `src/main/agent/claude-argv.ts` passes `--tools ''`. **Verified locally on CLI 2.1.339:** with `--tools ''`, the CLI's `ToolSearch` tool is absent, so **every MCP tool loads upfront with its full schema**. The docs say the same: "If you deny `ToolSearch` or leave it out of `--tools`, MCP tools load upfront instead" ([code.claude.com/docs/en/mcp#configure-tool-search](https://code.claude.com/docs/en/mcp#configure-tool-search)).
- Scoping is static: `toolsForScope('generation' | 'brand-kit')` in `src/shared/agent-tools.ts`. Spec 046 removes scope and moves to a pack registry with `tier` and `requires` gating.

### Local probe results (CLI 2.1.339, claude-opus-5-5, hand-written stdio MCP server, scratch only)

| Setup | Total input tokens, first turn | Model sees |
|---|---|---|
| 30 tiny tools, `--tools ''` | 6,155 | 30 full schemas |
| 30 tiny tools, `--tools ToolSearch` | 4,901 | 30 bare names, no schemas |
| 1 tool (alwaysLoad), `--tools ToolSearch` | 3,962 | baseline |
| 300 tiny tools, `--tools ToolSearch` | 8,156 | about **14 tokens per deferred name** |
| 300 tiny tools, `--tools ''` | 26,096 | about 74 tokens per tool (one string param; real tools cost several times more) |

What the probes showed:

- `_meta["anthropic/alwaysLoad"]: true` on a tool in `tools/list` keeps that tool loaded upfront while the others stay deferred. Verified.
- The model found a deferred tool by its description ("sparkle poster"), loaded it and called it in the same turn. Verified.
- On `--resume`, the server listed only 5 of the 30 tools, including dropping the tool the model had discovered earlier. The turn did not fail: the model reported the tool "is no longer available", and the call never reached the server. Cache reads stayed high: 10,988 of 11,755 input tokens. This was one sample, so treat the cache result as observed, not guaranteed.

## 2. Primary sources: what each vendor offers

### Anthropic API: tool search, `defer_loading`, programmatic tool calling, examples

- **Tool search tool** ([docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool)). Status is stable. There are two variants, `tool_search_tool_regex_20251119` and `tool_search_tool_bm25_20251119`. You send every definition on every request and mark the deferred ones `defer_loading: true`. A search returns `tool_reference` blocks, 5 by default (`limit` can be 1 to 10,000), which the API expands into full definitions. Up to **10,000 deferred tools** per request. At least one tool must stay non-deferred. A deferred tool can't carry `cache_control`.
- **Custom client-side search.** Your own tool can return `tool_reference` blocks, for example from embeddings. This is only available through the raw API; the CLI gives us no hook for it.
- **Selection accuracy:** "degrades once you exceed 30–50 available tools." Tool search "typically reduces [definitions] by over 85 percent."
- **Caching** ([tool use with prompt caching](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-use-with-prompt-caching)): "Deferred tools are not included in the system-prompt prefix … The prefix is untouched, so prompt caching is preserved." But "Modifying tool definitions" invalidates the **entire** cache (tools, then system, then messages).
- **Advanced tool use blog** ([anthropic.com/engineering/advanced-tool-use](https://www.anthropic.com/engineering/advanced-tool-use)):
  - Tool search: about 85% fewer tokens (77K down to 8.7K context in their 50+ tool example). MCP eval accuracy rose from 49% to 74% on Opus 4 and from 79.5% to 88.1% on Opus 4.5. Keep the 3 to 5 most-used tools non-deferred.
  - Programmatic tool calling: tokens fell from 43,588 to 27,297 (37% less) on complex research tasks. GIA rose from 46.5% to 51.2%.
  - Tool use examples (`input_examples`): accuracy on complex parameters rose from 72% to 90%.
- **Code execution with MCP** ([blog](https://www.anthropic.com/engineering/code-execution-with-mcp)): tools are presented as TypeScript files, and a `search_tools` tool can return name only, name plus description, or the full schema. Tokens fell from about 150,000 to about 2,000 (98.7%). This needs a sandbox.
- **Writing tools for agents** ([blog](https://www.anthropic.com/engineering/writing-tools-for-agents)): namespace by service (`asana_search`); build fewer, consolidated, workflow-level tools; offer a `response_format` concise/detailed enum (72 vs 206 tokens in their example); evaluate tools with held-out task sets and track accuracy, tool calls, tokens and errors.
- **Agent Skills** ([blog](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)): three levels of progressive disclosure. Name and description sit in the prompt, the `SKILL.md` body loads on demand, and linked files load only when needed. This is the same pattern applied to instructions instead of schemas.

### Claude Code CLI / Agent SDK (what the engine we ship supports today)

From [code.claude.com/docs/en/mcp](https://code.claude.com/docs/en/mcp) and [agent-sdk/tool-search](https://code.claude.com/docs/en/agent-sdk/tool-search):

- **Tool search is on by default.** "Only tool names and server instructions load at session start." There is no fixed per-server cap; the practical limit is the context budget. The SDK limit is 10,000 tools, with 5 results per search.
- **`ENABLE_TOOL_SEARCH`:** unset or `true` defers; `auto` defers only once deferrable definitions reach 10% of the context window; `auto:N` sets a custom percentage; `false` loads everything upfront. `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS` forces tool search off.
- **Controlling one tool or one server:**
  - A tool sets `_meta["anthropic/alwaysLoad"]` in `tools/list`.
  - A server config sets `"alwaysLoad": true|false`. `false` keeps even author-marked tools deferred, which needs v2.1.287 or later.
- **Description limits:** 4,096 characters for server instructions and upfront tool descriptions; 16,384 characters for descriptions loaded through search. "Put the words Claude would search for near the start." Server `instructions` should say what category of tasks the server handles and when to search for its tools.
- **`list_changed`:** "In non-interactive mode with the `-p` flag and in the Agent SDK, Claude Code refreshes only the tool list on these notifications." Mid-turn tool additions are therefore possible in principle, but only from a server that keeps a notification stream open. Ours does not.
- **Discovered tools persist:** they stay "available for subsequent turns until the SDK compacts the messages where the agent discovered them". After compaction the agent searches again. **There is no explicit unload.**
- **Gateways:** behind `ANTHROPIC_BASE_URL`, the gateway must forward `defer_loading` and `tool_reference`. v2.1.305 and later retry without tool search after a 400 or 422.

### OpenAI (Responses API, Codex)

- **Tool search** ([developers.openai.com tool-search guide](https://developers.openai.com/api/docs/guides/tools-tool-search)):
  - Add `{"type":"tool_search"}` and mark tools `defer_loading: true`. The name and description stay visible; the schema is deferred.
  - **Namespaces** are recommended (fewer than 10 functions per namespace) because models were "primarily trained to search those surfaces".
  - Hosted or `execution: "client"` search; the client mode suits tenant- or project-dependent catalogs.
  - Discovered tools are "injected at the end of the context window", but "changing the loaded tool set will break the model's cache from that point forward."
  - Requires `gpt-5.4` or later. No benchmark numbers are published.
- **Codex** ([config reference](https://learn.chatgpt.com/docs/config-file/config-reference)):
  - Per-server `enabled_tools` and `disabled_tools`.
  - `omit_tools_from = ["direct" | "deferred" | "code_mode"]`. The "deferred (tool search)" surface means Codex defers MCP tools behind tool search.
  - `tool_input_schema_max_bytes` (default 5,000).
  - `startup_readiness = "catalog"` (a cached tool catalog).
  - `features.code_mode.*` (under development).
  - Supports streamable HTTP with `bearer_token_env_var`, so our MCP bridge can be reused.
  - *Unverified:* whether deferral is on by default in the Codex version we would ship (only a third-party blog claims so), and how Codex handles `list_changed`.

### Google Gemini

- **Gemini API Tool Retrieval** ([Google blog](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-tool-retrieval/)): preview in the Interactions API, Gemini 3.6 and later. It uses `tool_search` with `defer_loading`, also on an `mcp_server` entry. Server or client execution. Deferred schemas stay out of the prefix "which helps prefix caching". No numbers are published.
- **Gemini CLI:** only `includeTools` and `excludeTools` per server ([docs](https://www.geminicli.com/docs/tools/mcp-server)). *Unverified:* no deferral setting was found.

### Others

- **GitHub Copilot CLI** ([docs](https://docs.github.com/en/copilot/concepts/agents/copilot-cli/tool-search)): tool search applies only above roughly 30 tools; per-server `deferTools: "auto" | "never"`; loaded tools persist for the whole conversation.
- **Kiro CLI:** opt-in tool search ([docs](https://kiro.dev/docs/cli/mcp/tool-search/)). Not read in depth.
- **DeepSeek-style engines** (raw chat completions with function calling): no native deferral is known. *Unverified.* They need our own meta-tools.

## 3. Open-source and research prior art

| Project / paper | What it does | Reported result | Licence | Use for us |
|---|---|---|---|---|
| RAG-MCP ([arXiv 2505.03275](https://arxiv.org/abs/2505.03275)) | Retrieve relevant MCP servers or tools before the LLM call | >50% fewer prompt tokens; selection accuracy 43.13% vs 13.62% | paper | Idea: retrieve, then inject |
| MCP-Zero ([arXiv 2506.01056](https://arxiv.org/abs/2506.01056), [xfey/MCP-Zero](https://github.com/xfey/MCP-Zero)) | Model *actively requests* tools. Hierarchical routing: server first, then tool. | 2,797 tools (248.1k tokens); 98% token cut on APIBank | MIT | Idea: `find_tools` with a pack filter (two-level) |
| ScaleMCP ([arXiv 2505.06416](https://arxiv.org/abs/2505.06416)) | Retriever as a tool; tool store auto-synced from MCP servers (CRUD); weighted embeddings (TDWA) | 5,000 servers; no headline numbers in the abstract | paper | Idea: catalog synced from the pack registry; index name and synthetic questions |
| Toolshed ([arXiv 2410.14594](https://arxiv.org/abs/2410.14594)) | Enriched tool docs plus query rewriting plus rerank | Recall@5 +46% / +56% (ToolE), +47% (Seal-Tools), absolute | paper | Idea: write good `searchText`/examples per tool |
| ToolLLM / ToolBench ([arXiv 2307.16789](https://arxiv.org/abs/2307.16789)) | Neural API retriever over 16,464 APIs in 49 categories | n/a here | Apache-2.0 | Category tree, retriever evals |
| langgraph-bigtool ([GitHub](https://github.com/langchain-ai/langgraph-bigtool)) | Registry plus embedding store plus `retrieve_tools`; custom retrieval (e.g. by category `Literal`) | n/a | MIT (Python) | Pattern reference only (we are TS) |
| Docker MCP Gateway dynamic tools ([docs](https://docs.docker.com/ai/mcp-catalog-and-toolkit/dynamic-mcp/), [repo](https://github.com/docker/mcp-gateway)) | Meta-tools `mcp-find`, `mcp-add`, `mcp-remove`, `mcp-config-set` mutate the session's servers | n/a | MIT | Closest match to our `find_tools`/`load_tools` |
| Cloudflare Code Mode ([blog](https://blog.cloudflare.com/code-mode/), [MCP blog](https://blog.cloudflare.com/code-mode-mcp/), [cloudflare/agents](https://github.com/cloudflare/agents)) | 2 tools (`search`, `execute`) over 2,500+ endpoints, run in V8 isolates | About 1,000 tokens vs 1.17M (99.9%) | MIT | Later: batch or automation flows; needs a sandbox |
| Goose Tool Router ([docs](https://block.github.io/goose/docs/guides/managing-tools/tool-router)) | LLM or vector pre-selection of tools from enabled extensions | n/a | Apache-2.0 | Idea: pre-select per turn on engines without deferral |
| Letta ([docs](https://docs.letta.com/api-reference/agents/tools/attach)) | Attach and detach tools per agent; tool rules (terminal, max count, child) | n/a | Apache-2.0 | Idea: per-session loaded set; tool rules |
| MetaMCP ([repo](https://github.com/metatool-ai/metamcp)), IBM ContextForge ([repo](https://github.com/IBM/mcp-context-forge)) | MCP aggregators and gateways with namespaces and filtering | n/a | MIT / Apache-2.0 | Ideas; too heavy to embed in Electron |
| MiniSearch ([repo](https://github.com/lucaong/minisearch)) | In-memory full-text and BM25-like search in TS, zero dependencies | n/a | MIT | **Reuse** for the catalog index |
| transformers.js ([repo](https://github.com/huggingface/transformers.js)) | Local embeddings in Node | n/a | Apache-2.0 | Optional phase-4 semantic search (model weight licence to check) |

OpenHands is MIT apart from its enterprise directory. It was not studied for tool selection.

## 4. Comparison of approaches

Token cost is the per-session context cost at about 1,000 tools. Engine portability compares Claude CLI, Codex, Gemini CLI and raw APIs.

| Approach | Token cost | Selection accuracy | Complexity for us | Engine portability | Lifecycle fit (add/remove/update) |
|---|---|---|---|---|---|
| A. All upfront (today) | Very high: about 200–800 tokens × N, so 1000 tools would not fit | Degrades past 30–50 tools | None | Universal | Any change rewrites the prefix, so the whole cache is lost |
| B. Static gating (enabled packs, `requires`, session kind) | Medium: shrinks N but no on-demand loading | Good while N stays under ~30 | Low; already planned in spec 046 | Universal | Good; changes land at turn boundaries |
| C. Engine-native deferral (Claude `ToolSearch` + `alwaysLoad`, OpenAI/Codex `tool_search`, Gemini API) | Low: ~14 tokens per name on the Claude CLI (measured); OpenAI and Gemini keep name plus description visible | High (Anthropic: 49→74%, 79.5→88.1%) | **Very low on Claude: pass `--tools ToolSearch`** | Claude CLI yes; Codex yes (partly verified); Gemini CLI no; raw DeepSeek no | Good: deferred list changes keep the cache (documented; observed once) |
| D. Own catalog plus `find_tools` meta-tool, tools registered per turn (RAG-MCP, MCP-Zero, Docker `mcp-find`) | Lowest at scale: only core + meta-tools + loaded set; names are never listed | High if retrieval is good; we own and can evaluate the retriever | Medium | **Universal (plain MCP)** | Best: the catalog is the single source of truth; tombstones and versions are under our control |
| E. Generic dispatcher (`find_tools` + `run_tool(name,args)`) | Lowest | Lower: schemas arrive as text and the model fills args with no native validation; Zod errors help it recover | Low–medium | Universal | Good; tools are usable in the same turn on any engine |
| F. Code mode (Cloudflare, Anthropic code execution, PTC) | Lowest, plus small intermediate results | Strong for chained or batch work; overkill for chat-style UI tools | High: needs a sandbox and a JS runtime | Engine-agnostic if we host the sandbox | Good, since the API surface is code |
| G. Router plus per-pack sub-agents | Medium: each sub-agent sees one pack | Good within a pack; hand-off errors across packs | High | CLI-specific sub-agent features vary | OK |
| H. Skills-style docs per pack | Low: about one line per pack upfront | Improves *how* tools are used | Low; spec 046 already plans per-tool skills | Universal (plain text) | Good |

## 5. Recommended architecture

Approaches B + C + D + H, with E as the fallback for engines that cannot load tools mid-turn, and F deferred.

```
ToolPack (manifest, Zod) ─▶ ToolCatalog (index + versions + tombstones) ─▶ LoadingPolicy (per session)
                                                                          │
                       ┌──────────────────────────────────────────────────┴───────────────┐
                 EngineAdapter: claude-cli                                    EngineAdapter: generic-mcp
         (native ToolSearch + alwaysLoad, all eligible tools)       (core + meta-tools + session LoadedSet)
```

1. **Tool manifest (in each pack).** Extend spec 046's `ToolPack` with per-tool metadata, all as Zod:
   - `name` is stable and namespaced by pack. It is the MCP name, and the CLI shows it as `mcp__motionwright__<name>`. Use `<pack>_<verb>_<object>`, for example `poster_render_still` or `audio_make_voiceover`, so one regex or BM25 query matches a whole pack. The Anthropic docs recommend this prefixing.
   - `version` (semver) and `schemaHash`, computed from the JSON Schema.
   - `summary`: one line with keywords first, because search reads the start of a description.
   - `searchText`: synonyms and 2–5 user phrasings, following Toolshed and ScaleMCP's synthetic questions.
   - `tags`, `tier`, `requires`, `costHint` (free/paid/slow), `core: boolean` and `deprecated: { replacedBy, until }`.
2. **ToolCatalog (main process, single source of truth).**
   - It is built from the pack registry at startup and rebuilt when packs change. It holds a MiniSearch index (MIT) over name, summary, searchText, tags and parameter names, and its `catalogHash` goes into session logs.
   - It keeps **tombstones** for removed tools (`{ name, removedIn, replacedBy }`), so a call to an old name from a resumed session gets an actionable error such as "use `poster_render_still`".
   - Embeddings (transformers.js, Apache-2.0) are optional in phase 4, used only if offline recall evals show BM25 is not enough.
3. **Discovery meta-tools (ours, always loaded, engine-agnostic).**
   - `find_tools({ query, pack?, limit≤8 })` returns compact cards: name, summary, pack, `requires` status ("needs ffmpeg — ask user to install") and cost hint. It does **not** return schemas. This is the two-level MCP-Zero routing: pack, then tool. Unmet `requires` are surfaced here instead of hiding the tool silently, which spec 046 wants.
   - `load_tools({ names })` adds tools to the session's LoadedSet. It returns their schemas as text so engines without mid-turn refresh can use `run_tool` this turn.
   - `run_tool({ name, args })` is the dispatcher fallback. It validates args with the catalog's Zod schema and returns field-level errors.
   - On the Claude CLI adapter these three are optional, because native ToolSearch already covers find and load. Keep them registered but described as "for pack status and requirements", or drop them there after evals.
4. **LoadingPolicy (per session, persisted with the session).**
   - The **core set**, always loaded and kept at 5–10 tools, is fixed per app version: `ask_questions`, `show_plan`, `record_decision`, `write_files`, `list_attachments`, plus the meta-tools.
   - **Eligible set** = tools whose pack is enabled and allowed for the tier. Tools with unmet `requires` stay in the catalog but are marked unavailable.
   - **LoadedSet** = what the agent has loaded, with `lastUsedTurn` and the version seen. It is only used by the generic adapter.
   - **Seeding:** at session start, pre-load the tools of the pack the user started from, for example "New poster" pre-loads the poster pack. This avoids a search round trip on turn 1, since Copilot and the Claude SDK note one extra round trip per search.
5. **Engine adapters.**
   - **claude-cli (now):**
     - Change `--tools ''` to `--tools ToolSearch`, and keep `--disallowedTools` for the file, shell and web tools. This changes an ADR-0011 barrier, so add a note to the ADR.
     - The MCP server lists *all eligible* tools. Core tools carry `_meta: { "anthropic/alwaysLoad": true }`.
     - The server `instructions` (≤4,096 characters) list the packs and when to search. This is the "describe tool categories in the system prompt" advice.
     - Leave `ENABLE_TOOL_SEARCH` unset (defaults on); `false` would be the debug switch.
     - Discovered tools persist across `--resume` turns automatically.
     - At about 14 tokens per deferred name, 1,000 tools add about 14K cached tokens. That is fine up to a few hundred tools; past roughly 500, switch the CLI adapter to listing core + LoadedSet as well (the generic mode).
   - **generic-mcp (Codex, Gemini CLI, DeepSeek-style harnesses, Claude above ~500 tools):**
     - The per-turn MCP server lists core + meta-tools + LoadedSet, sorted deterministically.
     - Tools loaded during a turn are callable via `run_tool` immediately and become native tools on the next turn, because we already rebuild the server for every turn.
     - On Codex, also rely on its native deferral where enabled (`omit_tools_from` controls the surface). *Unverified:* the default.
   - Optional later: hold an MCP notification stream (stateful session) and send `notifications/tools/list_changed` after `load_tools`. The Claude CLI refreshes the tool list on this in `-p` mode (documented, not yet tested with our bridge).
6. **Unloading.**
   - Claude native: we cannot unload; tools drop out after compaction. That is fine.
   - Generic adapter: at a turn boundary, drop LoadedSet tools unused for 8 or more turns (a tunable). Unloading changes the native tool list, and on non-deferring engines that **invalidates the cache from the tools prefix on**. So unload rarely and in batches, and only when the LoadedSet passes a budget (for example 25 tools or 8K tokens). Prefer cache stability to minimal context.
7. **Versioning and lifecycle.**
   - Tool names are immutable contracts.
   - A **compatible** change (new optional parameter, better description) keeps the name and bumps the minor version.
   - A **breaking** change uses a new name (`_v2`). The old name stays as a deprecated alias for one release; its description says "Deprecated, use X", and `find_tools` ranks it last. Then it becomes a tombstone.
   - A session records `catalogHash` and the versions it used. On resume, a tool whose `schemaHash` changed is re-surfaced in a one-line note in the next turn's user message, not the system prompt, to keep the prefix stable.
   - Paid and automation tools must declare `requires` credentials. They are eligible only when configured, and they show a cost hint in `find_tools`.
8. **Caching rules.**
   - Keep the system prompt and core tool list byte-stable within an app version, with tools sorted by name and no timestamps.
   - Put everything dynamic (pack status, loaded-tool notes) at the end of the conversation.
   - Never change the core set mid-session.
   - Log cache read vs creation tokens from the stream-json `usage` per turn, already available in the result event, and show it in the Activity console (spec 037) to catch regressions.
9. **Tests and evals.**
   - **Unit tests (vitest):**
     - Every manifest parses.
     - Names are unique and match `^[a-zA-Z0-9_-]+$`, and their length fits within the 64-character tool-name limit counting the `mcp__motionwright__` prefix. *Unverified:* the 64-character limit; check the define-tools docs.
     - The summary is 160 characters or fewer, and descriptions are 4,096 characters or fewer for core and 16,384 for deferred tools.
     - No tool is both core and deprecated.
     - Tombstones resolve.
     - `schemaHash` changes require a version bump, enforced by a snapshot test.
   - **Offline retrieval eval (deterministic, in `pnpm check`):** a golden file of 100+ `(user utterance → expected tool[s])` pairs, written per pack when the pack is added. Assert Recall@5 of `find_tools` ≥ 0.9 and fail CI on regression. This is Toolshed's metric and needs no LLM.
   - **Live eval (opt-in, like `claude-cli.real.test.ts`):** about 30 scripted conversations through the real CLI. Measure correct-tool rate, searches per task, turns, input tokens and cache-read ratio. Compare `--tools ''` against `ToolSearch` against generic mode before changing defaults, as OpenAI recommends.

## 6. Phased adoption

1. **Phase 0 (one small slice, now):**
   - `--tools ToolSearch`.
   - `anthropic/alwaysLoad` on core tools.
   - Server `instructions` listing the packs.
   - Measure tokens with the live eval.
   - Expected gain: today's ~30 tools stop costing full schemas every turn. Allowed by the docs and verified by our probe.
2. **Phase 1 (with spec 046 slice B):**
   - Extend `ToolPack` with the manifest fields.
   - Build the ToolCatalog with MiniSearch, tombstones and the unit tests.
   - Seed loads from the session's starting pack.
3. **Phase 2:**
   - Add the `find_tools` meta-tool with `requires` status, plus the offline Recall@5 eval in CI.
   - Add the `generic-mcp` adapter with a per-session LoadedSet plus `load_tools`/`run_tool`. It is needed before the first non-Claude engine.
4. **Phase 3 (paid and automation packs, 300+ tools):**
   - Switch the Claude adapter to generic mode above a threshold (count or estimated tokens).
   - Unloading policy.
   - Deprecation aliases.
   - Optionally a stateful MCP session with `list_changed`.
5. **Phase 4 (only if evals demand it):**
   - Embedding search (transformers.js).
   - Per-pack sub-agents.
   - Code mode (Cloudflare `codemode`, MIT) for batch automation such as "publish 20 clips".

## 7. Risks

- **The CLI drives the behaviour, and it changes fast.** Tool search defaults, `alwaysLoad` semantics and description limits have changed across 2.1.2xx–2.1.3xx. Pin a minimum CLI version in the setup health check (spec 032), and keep the live eval to catch drift.
- **ADR 0011 barrier.** Adding `ToolSearch` to `--tools` enables a built-in tool. It only searches the tool list, but this must be written into the ADR, and `--disallowedTools` must stay.
- **Search misses.** A poorly described tool is never found. Mitigate with keyword-first summaries, `searchText` phrasings, the Recall@5 CI gate and the pack list in server instructions.
- **Extra round trips.** Each search costs one model step. Mitigate by seeding the starting pack and keeping the core set to 5–10 tools.
- **Cache invalidation.** Any change to *upfront* tool definitions resets the whole cache. Only the deferred or appended paths keep it, and OpenAI says changing the loaded set breaks the cache from that point on.
- **`run_tool` dispatcher quality.** The model fills args from text schemas with no grammar-constrained decoding, so it makes more argument errors. Keep it as a fallback; native registration on the next turn is the main path.
- **Removed tools in resumed sessions.** The Claude CLI handles them gracefully (verified), but other engines may error. Tombstones plus `run_tool` keep this safe.
- **Name-list cost at very large N.** At about 14 tokens per name, 1,000+ tools on Claude native would cost about 14K tokens per session. The generic mode avoids this.

### Unverified items

- Codex's default deferral and its `list_changed` handling.
- Gemini CLI deferral; DeepSeek-style engines.
- The 64-character tool-name limit.
- `list_changed` with our bridge.
- Whether the cache holds in every resume case when the deferred list changes (one sample).
- Cloudflare Code Mode licence: the repo is MIT, but the package was not checked individually.
