# 0011. Agent harness: scope, context and app-provided tools

Status: Accepted · Date: 2026-12-08 · Amended by 0020, 0021, 0023 (one agent, dynamic tools, sessions)

## Context

The chat is the main interface. Left alone, a general-purpose agent drifts into unrelated questions, forgets earlier feedback, repeats mistakes and can do more on the user's machine than it should. We want the agent focused on one generation, with a complete memory of it.

## Decision

**1. The chat is made of typed blocks, not only text.** Block types: text, form, choices, navigation button, research result, plan, progress, result (video or image), error and version note. Blocks are defined as Zod schemas. Forms and buttons are drawn by the app and cost no tokens.

**2. The first message is from the app.** It is a settings form: what the user is making, brand kit, style, voice, music and a description. If there is no brand kit, the agent asks the basic questions (colors, fonts, tone) as a short form, not as a long conversation.

**3. The agent acts through tools the app provides**, exposed to the Claude CLI:

- show a form, open a settings panel (voice, music, brand kit), update the generation's settings
- write composition files inside the generation's folder
- start a render, show a result
- search the web (ADR 0012), when enabled

The agent has no general shell access. If a command is needed, it becomes a named app tool. Tool and folder permissions are set with the CLI's own permission options, so they are enforced by the CLI, not only requested in a prompt.

**4. Staying on topic uses two layers.** The hard layer is the tool and folder restriction above. The soft layer is a rule in the session prompt: decline unrelated requests in one short line and return to the generation. The soft layer depends on the model and will not be perfect. The docs must say so.

**5. Context lives in files.** Each generation folder holds: the locked settings, the brief, decisions made, a running list of user feedback and corrections, and the version list. A compact summary of these is given to the agent on every turn. The CLI's own session is resumed for continuity, and a fresh session can rebuild full context from the files. This is how the agent avoids repeating the same mistake.

**6. Opening a settings panel from the chat** (add a voice, add music, edit a brand kit) uses a slide-over panel over the chat, so the conversation stays in place. When the user saves, the chat continues with the new item preselected.

## Consequences

- Cheaper turns: forms and state files replace long back-and-forth.
- A new "app tools" interface and a chat block schema must be designed carefully. They are the contract between the agent and the UI, and they need contract tests with a fake agent.
- Quality depends on the system prompt and tools, so they are versioned and tested like code.
- Locked settings (ADR 0010) are enforced in the tool layer: the agent's update-settings tool rejects changes to kind or destination.
