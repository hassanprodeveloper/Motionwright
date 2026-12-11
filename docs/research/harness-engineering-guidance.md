# Harness engineering guidance from the labs and the literature (checked 2026-12-10)

Question: what do Anthropic, OpenAI and Google, plus the research papers, say about building an agent harness? And what does that mean for spec 046 (one engine-agnostic agent, our own tool catalog, a global job queue, many sessions, creative and media output)?

Scope: primary sources only (lab engineering posts, official SDK and API docs, arXiv). Tool catalog and dynamic loading are covered in `docs/research/tool-context-management.md` and are only cross-referenced here.

Legend: **[V]** means we read the source and the claim is in it. **[U]** means unverified: the claim came from a search summary or secondary text, or it is our own inference. Quotes are short excerpts.

---

## 0. The ten points that matter most

1. **Start simple and add structure only when an eval shows it helps.** "Every component in a harness encodes an assumption about what the model can't do on its own" ([Anthropic, harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)) [V]. Use one agent with good tools before adding subagents ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)) [V].
2. **Context is a scarce resource that degrades as it grows.** Measured on 18 models ([Chroma, Context Rot](https://www.trychroma.com/research/context-rot)) [V]. Accuracy drops when the relevant passage sits mid-context ([Lost in the Middle, arXiv 2307.03172](https://arxiv.org/abs/2307.03172)) [V].
3. **Treat the context as a view that the harness builds each turn from durable state.** Do not treat the chat log as the state. "Context is a compiled view over a richer stateful system" ([Google ADK blog](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/)) [V].
4. **Keep large artifacts out of the prompt and pass handles.** Load the content only when it is needed ([Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), [ADK artifacts](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/)) [V].
5. **Verify against ground truth from the environment.** Self-critique alone is not enough. LLMs "struggle to self-correct ... without external feedback" ([arXiv 2310.01798](https://arxiv.org/abs/2310.01798)) [V]. For media, the ground truth is the render: render, look, check, revise ([MoVer](https://arxiv.org/abs/2502.13372), [Idea2Img](https://arxiv.org/abs/2310.08541), [MatPlotAgent](https://arxiv.org/abs/2402.11453)) [V].
6. **Use a separate evaluator, not self-grading.** "Agents reliably skew positive when grading their own work" ([harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)) [V].
7. **Long jobs must not block the loop.** Start the job, return a handle, and end or continue the turn. Resume the agent with the result when the job finishes ([Anthropic async tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools), [ADK LongRunningFunctionTool](https://adk.dev/tools-custom/function-tools/), [MCP Tasks](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/tasks)) [V].
8. **Keep durable progress notes outside the context window.** Store the brief, plan, decisions and status as structured files that every new turn reads first ([long-running harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), [Codex long-horizon](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex)) [V].
9. **Keep the prompt prefix stable.** Append new content rather than editing old content. Changing tools or the system prompt mid-session breaks the cache ([Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)) [V].
10. **Base evals on real tasks, read the transcripts, and measure consistency (pass^k), not only best-of-k** ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), [τ-bench](https://arxiv.org/abs/2406.12045)) [V].

---

## 1. Loop

| # | Practice | Source |
|---|---|---|
| L1 | Prefer workflows (fixed code paths) where the steps are known, and agents where they are not. Patterns: chaining, routing, parallelization, orchestrator-workers, evaluator-optimizer. | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) [V] |
| L2 | The loop is: model, then tool calls, then results appended, then model again, until the model emits no tool call. Agents should get "ground truth" from the environment at each step. | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), [SDK agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop.md), [Codex loop](https://openai.com/index/unrolling-the-codex-agent-loop/) [V] |
| L3 | Always set stopping conditions: max turns and a spend cap. The SDK returns `error_max_turns` and `error_max_budget_usd` result subtypes. Treat `stop_reason: refusal` separately. | [SDK agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop.md) [V] |
| L4 | Work one feature or unit at a time. Agents tend to one-shot a task and declare victory early. Fix this with an explicit checklist plus a verification step before an item is marked done. | [Long-running harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) [V] |
| L5 | Add a get-your-bearings routine at the start of each session: read the progress notes and recent history, then run a quick smoke check before new work. | [Long-running harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) [V] |
| L6 | Break long tasks into milestones, each with acceptance criteria and a validation command. Stop and fix when a validation fails. Keep "decision notes to avoid oscillation". | [Codex long-horizon](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex) [V] |
| L7 | Plan, then act. Make the planning steps visible to the user (transparency). Plan mode with clarifying questions is the SDK's built-in version. | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), [SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input.md) [V], planning survey [arXiv 2402.02716](https://arxiv.org/abs/2402.02716) [V title only] |
| L8 | Interleave reasoning and acting (ReAct). The model should reason over each observation before the next action. | [ReAct, arXiv 2210.03629](https://arxiv.org/abs/2210.03629) [V title] |
| L9 | Reflection helps only when it has a signal to work from. Self-Refine reports about 20% average gains. Reflexion stores verbal lessons in memory. But intrinsic self-correction on reasoning can make results worse. | [Self-Refine 2303.17651](https://arxiv.org/abs/2303.17651) [V], [Reflexion 2303.11366](https://arxiv.org/abs/2303.11366) [V title], [2310.01798](https://arxiv.org/abs/2310.01798) [V] |
| L10 | Generator plus separate evaluator, with a rubric and few-shot calibration. Frontend design took 5 to 15 iterations. Agree "what done looks like" before work starts (a sprint contract). Later, drop scaffolding the newer model no longer needs. | [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) [V] |
| L11 | Cost check: the full harness cost $200 over 6 h, against $9 over 20 min for a solo run on the same task. Use heavy loops only where quality needs them. | [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) [V] |

## 2. Context

| # | Practice | Source |
|---|---|---|
| C1 | Context rot: performance "consistently degrades with increasing input length". Even one distractor hurts. Recall is worst for content in the middle of the window. | [Chroma](https://www.trychroma.com/research/context-rot), [2307.03172](https://arxiv.org/abs/2307.03172) [V] |
| C2 | Pitch the system prompt at the "right altitude": neither brittle if/else logic nor vague guidance. Use a few diverse, canonical examples instead of a list of edge cases. | [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) [V] |
| C3 | Retrieve just in time. Keep light identifiers (paths, ids, links) in context and load the content through tools. A hybrid approach preloads a little and explores the rest. | [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) [V] |
| C4 | Build context through named, ordered processors, not string concatenation. Scope it by default: each call or sub-agent gets only what it needs. | [ADK context blog](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/) [V] |
| C5 | Cache discipline: a stable prefix (instructions, identity, long-lived summaries) and a variable suffix (new turns, tool output). Append rather than edit. Swapping tools, the model or the sandbox mid-conversation breaks the cache. | [Codex loop](https://openai.com/index/unrolling-the-codex-agent-loop/), [ADK](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/) [V] |
| C6 | Compaction, step 1: clear stale tool results. API `clear_tool_uses_20250919` uses a trigger (default 100k tokens), keeps 3 tool uses, and has `exclude_tools` and `clear_at_least` (so a cache break is worth paying for). Step 2: summarize. Server-side `compact_20260112` is now Anthropic's recommended strategy. | [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) [V] |
| C7 | Compaction loses early instructions. Persistent rules belong in content that is re-injected every request (CLAUDE.md or the system prompt), not in the first user message. The SDK emits `compact_boundary`. A `PreCompact` hook can archive the transcript first. | [SDK agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop.md) [V] |
| C8 | Context reset versus compaction. A reset means a fresh agent plus a structured handoff. Anthropic used resets for "context anxiety" on Sonnet 4.5 and dropped them with Opus 4.5. Re-check this per model. | [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) [V] |
| C9 | Do not replay huge raw histories on resume: "the model frequently hallucinates intermediate steps that never happened". Resume from explicit state. | [ADK long-running blog](https://developers.googleblog.com/build-long-running-ai-agents-that-pause-resume-and-never-lose-context-with-adk/) [V] |
| C10 | Tool definitions are context too. Defer them, and search and load on demand. | See `tool-context-management.md` [V there] |

## 3. Memory

| # | Practice | Source |
|---|---|---|
| M1 | Separate the tiers. **Working context** is ephemeral. The **session** is the durable event log. **State** is an explicit schema. **Memory** is a searchable store across sessions. **Artifacts** are referenced by name and version. | [ADK context blog](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/), [ADK memory](https://adk.dev/sessions/memory/) [V] |
| M2 | Structured note-taking: persist a NOTES or progress file outside the window and reload it. Use JSON for checklists, because models are "less likely to overwrite JSON than Markdown". | [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), [long-running harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) [V] |
| M3 | Anthropic memory tool: client-side, a `/memories` directory, and an injected protocol ("ALWAYS VIEW YOUR MEMORY DIRECTORY BEFORE DOING ANYTHING ELSE ... ASSUME INTERRUPTION"). Before tool results are cleared, it warns the model so it can save what matters. Security: path-traversal checks, size caps, expiry, no secrets. | [Memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool) [V] |
| M4 | Track progress in an explicit state schema, not in chat history. Checkpoint every tool call. Wake on events rather than polling. | [ADK long-running blog](https://developers.googleblog.com/build-long-running-ai-agents-that-pause-resume-and-never-lose-context-with-adk/) [V] |
| M5 | Evolving "playbooks" that accumulate lessons work better than repeated rewriting, which causes brevity bias and context collapse (ACE: +10.6% on agents). | [ACE, arXiv 2510.04618](https://arxiv.org/abs/2510.04618) [V abstract] |
| M6 | Long-term memory systems extract, consolidate and retrieve salient facts. Mem0 reports gains over full-context baselines on LOCOMO. The numbers are self-reported. | [Mem0, arXiv 2504.19413](https://arxiv.org/abs/2504.19413) [V abstract], [MemGPT 2310.08560](https://arxiv.org/abs/2310.08560) [V title] |
| M7 | Sessions persist the conversation, not the files. Use file checkpointing or versioned outputs to revert. Fork a session to explore an alternative without touching the original. | [SDK sessions](https://code.claude.com/docs/en/agent-sdk/sessions.md) [V] |

## 4. Tools

| # | Practice | Source |
|---|---|---|
| T1 | Build a few thoughtful tools for high-impact workflows. Do not wrap every endpoint, and consolidate multi-step operations. | [Writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents) [V] |
| T2 | Namespace tools (`<pack>_<verb>`). Return meaningful, human-readable fields rather than UUIDs, and offer concise and detailed modes. | [Writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents) [V] |
| T3 | Budget tokens with pagination, filtering and truncation. Claude Code caps tool responses at 25k tokens by default. | [Writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents) [V] |
| T4 | Make errors actionable: "prompt-engineer your error responses". Lint-style errors should include the remedy. | [Writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents), [OpenAI harness engineering](https://openai.com/index/harness-engineering/) [V] |
| T5 | Poka-yoke arguments: absolute paths, enums, fewer parameters. Always return a `status` field. | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), [ADK function tools](https://adk.dev/tools-custom/function-tools/) [V] |
| T6 | Write descriptions as you would for a new teammate. Run evals, then let an agent read the transcripts and rewrite the tools. Anthropic saw a 40% drop in task time from agent-rewritten descriptions. | [Writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents), [multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system) [V] |
| T7 | Mark read-only tools (`readOnlyHint`) so they can run in parallel. Mutating tools run in sequence. | [SDK agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop.md) [V] |
| T8 | Skills use progressive disclosure: metadata, then the SKILL.md body, then linked files and scripts. Audit untrusted skills. | [Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills) [V] |
| T9 | Make the app legible to the agent. Codex used Chrome DevTools, logs and metrics so the agent could reproduce and verify its own work. | [OpenAI harness engineering](https://openai.com/index/harness-engineering/) [V] |

## 5. Subagents

| # | Practice | Source |
|---|---|---|
| S1 | Subagents buy context isolation, parallelism, specialized prompts and restricted tools. Only the final message returns to the parent, so pass everything the subagent needs in its prompt. | [SDK subagents](https://code.claude.com/docs/en/agent-sdk/subagents.md) [V] |
| S2 | They are costly. Multi-agent runs used about 15x the tokens of chat. Token use explains 80% of variance on BrowseComp. Use subagents only for high-value, parallel work. | [Multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system) [V] |
| S3 | Delegate with an objective, an output format, tool guidance and boundaries. Scale effort to the task: 1 agent with 3 to 10 calls for simple jobs. Condensed returns are usually 1,000 to 2,000 tokens. | [Multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system), [context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) [V] |
| S4 | Subagents should write outputs to storage and return references, to avoid a game of telephone. | [Multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system) [V] |
| S5 | Cap depth, concurrency and spend. In the SDK the defaults are depth 3 and at least 20 concurrent, and the budget cap covers subagents. `AskUserQuestion` is not available inside subagents. | [SDK subagents](https://code.claude.com/docs/en/agent-sdk/subagents.md), [user input](https://code.claude.com/docs/en/agent-sdk/user-input.md) [V] |
| S6 | When handing off, reframe the other agent's messages so the new agent does not take them as its own actions. | [ADK context blog](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/) [V] |
| S7 | OpenAI's guide says to get the most out of a single agent first, and to split only for complex logic or tool overload. | [OpenAI practical guide (PDF)](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) **[U: PDF text not extractable here; from search summaries]** |

## 6. Safety and permissions

| # | Practice | Source |
|---|---|---|
| P1 | SDK permission order: hooks, then deny rules, then ask rules, then mode, then allow rules, then `canUseTool`. Deny always wins. Modes: `default`, `dontAsk`, `acceptEdits`, `plan`, `auto` (a classifier), `bypassPermissions`. | [SDK permissions](https://code.claude.com/docs/en/agent-sdk/permissions.md) [V] |
| P2 | Per-tool approval policies: `always_ask` and `_meta["anthropic/requiresUserInteraction"]`. OpenAI uses `needs_approval` on tools, and a paused run is serialized as `RunState` JSON and resumed later. ADK has action confirmations. | [SDK permissions](https://code.claude.com/docs/en/agent-sdk/permissions.md), [OpenAI HITL](https://openai.github.io/openai-agents-python/human_in_the_loop/), [ADK confirmation](https://google.github.io/adk-docs/tools-custom/confirmation/) [V, ADK search-only **U**] |
| P3 | A pending approval can wait indefinitely. For long waits, use the PreToolUse `defer` decision so the process can exit and resume from the persisted session. | [SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input.md) [V] |
| P4 | Escalate to a human when a retry or failure threshold is passed, and before high-risk or irreversible actions. | OpenAI practical guide **[U]** |
| P5 | Treat async or external tool output as untrusted data, especially before risky steps. | [Async tools: safety page linked](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools) [V that the page exists; content **U**] |
| P6 | Layer guardrails (input and output checks run in parallel with the agent). | [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) [V] |

## 7. Async jobs (long renders, voice, model calls)

| # | Practice | Source |
|---|---|---|
| A1 | **Pattern:** the tool starts the work and returns a handle right away. The harness tracks it. Progress updates are optional. A final result is delivered later, and the agent continues. Anthropic API async tools use `status: "running"` and the `wait` tool. "The API keeps no connection open ... Your application runs the work, keeps track of the running calls". | [Async tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools) [V] |
| A2 | On cancel or shutdown, end the call with a `failed` result: "This tool call was stopped before it finished. Its outcome is unknown". Otherwise the model may wait forever. Batch progress updates, because each one costs a request. | [Manage async calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/manage-async-tool-calls) [V] |
| A3 | ADK `LongRunningFunctionTool`: the run "is ended / paused", and the client sends an intermediate or final `FunctionResponse` with the same call id (plus `invocation_id` when resumable). | [ADK function tools](https://adk.dev/tools-custom/function-tools/) [V] |
| A4 | MCP Tasks (experimental, spec 2025-11-25): `working`, then `input_required`, then `completed`, `failed` or `cancelled`. Uses `tasks/get` polling, `tasks/result`, an optional status notification (do not rely on it), and a TTL. | [MCP Tasks](https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/tasks) [V] |
| A5 | **Claude Code specifics.** Auto-backgrounding of long MCP calls and MCP tasks do **not** apply to a one-shot `claude -p`. A `-p` run reading `--input-format stream-json` needs `CLAUDE_AUTO_BACKGROUND_TASKS=1` and open input. In `-p` and the SDK, an MCP-task elicitation cancels the task. The idle MCP call timeout defaults to **5 min on HTTP servers** (30 min stdio). The overall `MCP_TOOL_TIMEOUT` defaults to about 28 h. | [Claude Code MCP](https://code.claude.com/docs/en/mcp) [V] |
| A6 | Waiting is the hard part. The agent should "sleep – truly sleep – and wake up only when an external event arrives". Apply the state transition atomically before the next inference. | [ADK long-running blog](https://developers.googleblog.com/build-long-running-ai-agents-that-pause-resume-and-never-lose-context-with-adk/) [V] |
| A7 | Production agents are stateful and errors compound. Resume from checkpoints rather than restarting. Lead agents that wait synchronously on subagents create a bottleneck. | [Multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system) [V] |

## 8. Evals and observability

| # | Practice | Source |
|---|---|---|
| E1 | Vocabulary: a task is run in trials. Each trial produces a transcript (trajectory) and an outcome (final state), which graders score. Use code graders where possible, model graders where needed, and human graders to calibrate. | [Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) [V] |
| E2 | Start with 20 to 50 tasks taken from real failures. Grade the outcome, not the path. Read transcripts. Keep capability evals (low pass rate) separate from regression evals (about 100%). | [Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) [V] |
| E3 | Report pass^k (all k trials succeed) for consistency. gpt-4o scored below 25% pass^8 on τ-bench retail. Simulate the user with an LLM for conversational agents. | [τ-bench](https://arxiv.org/abs/2406.12045), [Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) [V] |
| E4 | An LLM-as-judge with one rubric prompt (score 0 to 1 plus pass/fail) matched humans best. Judges have position, verbosity and self-enhancement bias. GPT-4 judges agree with humans about 80% of the time. | [Multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system), [arXiv 2306.05685](https://arxiv.org/abs/2306.05685) [V] |
| E5 | Trace everything: model calls, tool calls, guardrails and handoffs. Monitor decision patterns, not private content. Turn failures into eval cases. Roll out gradually. | [Multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system), [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/) [V] |
| E6 | Visual outputs can be graded by a vision model. Its scores correlate strongly with human scores on MatPlotBench. | [MatPlotAgent](https://arxiv.org/abs/2402.11453) [V abstract] |

## 9. UX and human in the loop

| # | Practice | Source |
|---|---|---|
| U1 | Clarifying questions: 1 to 4 questions per call, 2 to 4 options each, an optional HTML or markdown **preview** per option (useful for layouts and palettes), and always an "Other" free-text choice. | [SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input.md) [V] |
| U2 | Models tend to assume one reading of an ambiguous request. Ask when the interpretations would lead to different outputs. | [arXiv 2410.13788](https://arxiv.org/abs/2410.13788) [V], [STaR-GATE 2403.19154](https://arxiv.org/abs/2403.19154) [V title] |
| U3 | Approval responses can be richer than yes or no: approve, approve with edits, approve and remember, reject with a reason, suggest an alternative, or redirect with a new message. | [SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input.md) [V] |
| U4 | Users need progress while async work runs. Text written before a `wait` may arrive as a thinking block, so give the model a dedicated send-to-user or progress tool. | [Manage async calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/manage-async-tool-calls) [V] |
| U5 | Humans steer and agents execute. Humans turn feedback into acceptance criteria and validate outcomes. | [OpenAI harness engineering](https://openai.com/index/harness-engineering/) [V] |
| U6 | Show planning steps and checkpoints. Let users interrupt and redirect mid-run with streaming input. | [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), [SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input.md) [V] |

## 10. Creative and media agents specifically

| # | Practice | Source |
|---|---|---|
| V1 | **Render, verify, revise beats one-shot.** MoVer turns spatio-temporal requirements (timing, direction, relative placement) into checkable logic for SVG motion graphics and feeds failures back to the LLM. Correct animations rose from 58.8% with no iteration to 93.6% with up to 50 iterations. | [MoVer, arXiv 2502.13372](https://arxiv.org/abs/2502.13372) [V] |
| V2 | Visually grounded code synthesis with visual checks and program repair, for logo animation. Code-linked edit widgets beat prompt-only editing (n=16). | [LogoMotion, arXiv 2405.07065](https://arxiv.org/abs/2405.07065) [V abstract] |
| V3 | A multimodal model reviews draft images and gives directional feedback for the next prompt. It also remembers how the generator behaves. | [Idea2Img, arXiv 2310.08541](https://arxiv.org/abs/2310.08541) [V] |
| V4 | Code generation with a visual feedback module for error correction (charts). | [MatPlotAgent](https://arxiv.org/abs/2402.11453) [V] |
| V5 | Design evaluator criteria: **design quality, originality, craft, functionality**. It looked at the live page through Playwright screenshots and was calibrated with few-shot score breakdowns. | [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) [V] |
| V6 | Brand and style consistency: keep guidance as durable, structured state (a brand kit) that is re-injected each turn rather than recalled from chat. Check outputs against it (palette, fonts, logo usage) with code where possible. | Inference from C7, M1, M2 and E1 **[U]**. No primary source studies brand consistency in agents directly. |
| V7 | Artifacts: store renders and frames as versioned files and pass the agent handles plus small previews (a contact sheet or keyframes). Load full media only on demand. | Inference from C3, M1, S4 and [ADK artifacts](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/) **[U as applied to video]** |

---

## 11. What this means for Motionwright (spec 046)

Grounded in our current code: `claude -p --input-format stream-json --resume`, a stateless per-turn **HTTP** MCP server, `--tools ''`, `--permission-mode dontAsk`, `--setting-sources ''`, and our own `ask_questions` tool.

**Loop**
- Keep one agent (the spec is right, per L1 and S7). Add structure as code-driven workflows inside tools (for example, "render video" runs lint, then render, then frame checks, deterministically) rather than as more agents.
- Every turn needs a turn cap and a cost or time cap, and the UI must handle each ending distinctly: success, cap hit, refusal and crash (L3).
- Add a "session bearings" block that the harness injects at turn start. It holds the brief, current plan or checklist, brand kit id, outputs so far and pending jobs, all built from `session.json` and not from chat (L5, M2, C9).

**Context and memory**
- Because `--setting-sources ''` disables CLAUDE.md, anything that must survive compaction (brand rules, the brief, preservation instructions for the compactor) has to go in the appended system prompt or in per-turn injected state (C7). **[U: verify that the CLI compactor honours instructions in `--append-system-prompt-file`.]**
- Keep the system prompt and core tool list fixed per session for cache stability. Pack skills that load mid-session should arrive as tool results or messages, not as system-prompt edits (C5). This matches spec 046's dynamic-loading decision.
- Make `session.json` an explicit state schema (brief, plan items with status, decisions, jobs, outputs with versions). That makes it the source of truth, with the chat log as the audit trail (M1, M4).
- Cross-session memory (creator preferences, recurring series rules) is a later step. When we add it, use small, curated, append-or-refine entries (M5, M3 safety rules), not an auto-dump.

**Tools**
- Tool results must return handles and summaries (output path, version, duration, a small preview image), never raw media or large JSON (T2, T3, V7).
- Every tool returns `{status, ...}` with actionable errors, for example "text overflows safe area by 34px on frame 120; reduce font-size or wrap" (T4, T5).
- Mark read-only tools `readOnlyHint` so the CLI can run them in parallel (T7).

**Visual self-verification (the core quality lever)**
- Add `*_inspect` and verify tools that render keyframes or a contact sheet and run **deterministic checks first**: text overflow, safe-area violations, element overlap, contrast, timing bounds, brand palette and font conformance. Then return the image for the model to look at (V1, V4, L9).
- Cap the iterations (for example 3 automatic passes) and then show the user. MoVer needed up to 50 iterations, which is too costly here, so the budget is a product decision.
- Use a separate evaluator pass, a fresh context with a rubric (V5 criteria adapted for video: brief fit, brand fit, legibility, motion quality), for "final" outputs only (L10, L11).

**Async jobs and the global queue**
- **Critical finding (A5):** one-shot `claude -p` gets no MCP auto-backgrounding or MCP tasks, and our HTTP MCP server would fail an idle render call after **5 minutes** by default. The harness must own async, which spec 046 already intends. Concretely:
  1. `video_render` enqueues a job and returns `{status:"queued", jobId, position}` at once.
  2. The agent tells the user and ends its turn.
  3. When the job completes, the harness starts a new `--resume` turn whose user message is a structured `job_result` (status, output handle, preview, logs on failure). This is the ADK and Anthropic-async pattern (A1, A3, A6).
- Make cancellation and app shutdown write a terminal `failed` or `cancelled` job event, and have the next resume tell the agent the outcome is unknown (A2).
- If a session's agent is mid-turn when a job finishes, queue the completion event and deliver it after that turn ends. One active turn per session.
- Later, the Engine port could map this to native async where an engine has it (the Anthropic API `status:"running"`, or MCP tasks). Keep the queue's event model the same, to stay engine-agnostic.

**Safety and permissions**
- Spec 046 is "full access, no approvals" plus `risk` metadata. That matches L1 (simple first). When `publish` or paid tiers arrive, follow P2 and P3: approvals on `risk=publish|paid`, with the pending approval persisted so the app can restart while waiting.
- Treat web-research output and downloaded content as untrusted data in prompts (P5).

**UX**
- Extend `ask_questions` with option **previews** (HTML or SVG thumbnails for palettes, layouts and fonts) and an "Other" free-text choice (U1).
- Ask a brief, high-value set of questions only when interpretations diverge (U2). Recommended brief slots: purpose and platform, audience, duration and aspect ratio, brand kit, must-include assets, tone.
- Add a `report_progress` or status block for long work (U4). The queue sheet is the per-job view.

**Evals**
- Extend the planned tool-retrieval gate (top 5 at 90% or better) with a small **trajectory eval** suite: 20 to 30 real creator requests run on the fake engine and recorded transcripts. Grade with code first (right tools called, outputs exist, checks pass) and an LLM-judge rubric second. Report pass^k on a nightly real-engine run (E1 to E4).
- Log per turn: tools called, tokens, cache-read ratio, job wait time and verify-loop iterations (E5).

---

## 12. Open design decisions we must make

1. **Turn caps:** default max turns, wall-clock limit and cost or time cap per turn. What does the user see at each cap?
2. **Verify-loop budget:** how many automatic render, check and revise passes before handing to the user? Does it differ per tool (logo, still or video)?
3. **Evaluator:** use a separate fresh-context evaluator (costs an extra engine call) or only deterministic checks plus the main agent looking? Is it on for every output or only for "final"?
4. **Which deterministic checks ship first,** and are they Hyperframes-specific or generic over frames?
5. **Job-completion delivery:** is it an auto-resume turn, or a "ready" badge that waits for the user? What if several jobs finish together (batch them into one resume)? What if the user has closed the tab?
6. **Concurrency rule per session:** can the agent start a new render while one is queued? Is there a per-session job cap within the global queue?
7. **Cancellation semantics:** do user cancel, app quit and crash all produce the same agent-visible result text?
8. **Session state schema:** the exact `session.json` fields (brief, plan items, decisions, jobs, output versions) and which of them are injected every turn.
9. **Compaction policy:** rely on the CLI auto-compact, or have the harness start a fresh CLI session from the state snapshot (a context reset) after N turns or tokens? This needs a test of compactor behaviour with `--setting-sources ''`.
10. **Cross-session memory:** none in v1, a per-creator preferences file, or per-series rules attached to the brand kit?
11. **Brand consistency enforcement:** is the brand kit advisory (in the prompt) or enforced (validator in render tools that fails on off-palette colours or fonts)?
12. **Clarifying-question policy:** always ask a brief card first for new sessions, or only when ambiguity is detected? What is the maximum number of questions?
13. **Artifact handles:** naming and versioning of outputs, what preview the agent gets (contact-sheet size and frame count), and when full media is loaded.
14. **Approval model for future `publish` and paid tiers:** per-call approval, per-session grant, or spend budget, and how a pending approval persists across restarts.
15. **Eval harness:** where trajectory evals live (`pnpm check` with the fake engine, or a separate nightly real-engine job), and who labels the initial 20 to 30 tasks.
16. **Observability:** which trace fields are stored locally and for how long, and whether prompts and outputs are kept or only metadata.

## Sources not fully verified

- OpenAI "A practical guide to building agents" (PDF): we could not extract its text here. S7 and P4 rest on search summaries.
- Google ADK action-confirmation page and ADK 2.0 graph human-in-the-loop: seen only in search results.
- Reflexion, ReAct, MemGPT, STaR-GATE and the planning survey: we verified title and date through the arXiv API, not the full text.
- Anthropic's page "Handle async tool output safely" exists, but we did not read it.
