# 0012. Web research is on by default

Status: Accepted · Date: 2026-12-08 · Amends 0002 · Amended by 0023 (research is one global switch, `settings.research.enabled`; results live in the session, not a generation folder)

## Context

Helping a user refine an idea, find trends or find reference designs (for example what is working in a YouTube niche) needs web search. ADR 0002 said only prompts to Claude leave the machine.

## Decision

Web research is **on by default**. It is available to the agent as a tool in each generation. To keep users in control:

- The first time it is used, the app shows a one-line notice in the chat that search text goes out to the web through Claude.
- Every search appears in the chat as a research block, with the query and the sources used.
- It can be turned off in Settings (globally) and per generation.
- Only the search text and public page fetches leave the machine. The user's files, brand assets and voices are never sent.
- Research is for ideas and references. The agent must not copy another creator's design, text or footage. This is a rule in the agent's instructions and is called out in the docs.
- Search results are saved in the generation folder, so the same question is not searched again.

The YouTube research skill (trending and niche videos) uses this tool.

## Consequences

- ADR 0002's wording changes: the data that leaves the machine is prompts, and, when research is on, search queries. UI and docs must say this.
- Research costs tokens and time. The agent should search only when the user's idea needs it, not on every turn.
- Web content is untrusted input. Pages the agent reads can contain instructions aimed at it, so research results are handled as data and cannot trigger app tools by themselves.
