# 0014. Design brief: copy a design to another generation

Status: Accepted · Date: 2026-12-08

## Context

Creators often want the same look across kinds: a Reel that matches a YouTube video, or a YouTube video that matches a Reel. Kind and destination are locked within a generation (ADR 0010), and full templates are deferred.

## Decision

From any generation the user can **Copy design**. The app produces a **design brief**: portable text (Markdown) that describes the look, built by code from the generation's saved state:

- brand colors, fonts and logo reference
- style and motion notes
- layout and scene structure, and pacing
- voice and music choices
- the source destination, for context

The agent keeps a short design-notes file in each generation as part of normal work, so the brief does not need an extra model call.

**Using a brief:**

- Paste it into the start dialog ("Start from a design brief"), or into the chat of a new generation. The agent reads it, applies the look to the new kind and destination, and records it in the new generation's state.
- A **collection** can hold a design brief, so every new generation started inside it begins with that look.

**Not a template system.** There is no saved template library, no named slots and no gallery of templates. A brief is a text the user holds. Templates remain deferred (vision.md).

## Consequences

- Cheap to build: mostly assembling files that already exist.
- Briefs from other people are treated as user input, like any pasted text, and never as instructions with authority over the app's tools.
- The brief format is a documented schema, so it can later grow into a real template system without breaking old briefs.
