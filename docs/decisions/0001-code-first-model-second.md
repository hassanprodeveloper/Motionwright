# 0001. Code first, model second

Status: Accepted · Date: 2026-12-08

## Context

The app runs on the user's own Claude Code subscription. Every token the app spends is a token the user cannot spend elsewhere. Most steps in making a video (rendering, voiceover, captions, resizing, linting, file management) are deterministic and do not need a language model.

## Decision

If a step can be done with ordinary code, it is done with ordinary code. The model is used only for the creative core:

- the planning conversation (questions and decisions)
- writing the script
- designing scenes and layouts
- applying edits the user asks for in natural language

Everything else is code: rendering, ffmpeg work, resizing to destination presets, text-to-speech, transcription and word timing, music synthesis, design linting, health checks, storage cleanup and history.

## Consequences

- Each generation uses far fewer tokens than doing the same work in a terminal.
- Before an expensive model step the app can show an estimate, and use a lighter model for simple steps.
- Contributors must justify any new model call: "why can't code do this?"
- Deterministic steps are testable. Model steps need guardrails (linting, review) because their output varies.
- Results of model steps are cached so retries and small edits do not redo the whole job.
