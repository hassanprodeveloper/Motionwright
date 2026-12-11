# Glossary

Domain language for the harness. Use these words in code, UI copy, docs and prompts. "Avoid" lists words that cause confusion.

| Term | Meaning | Avoid |
|---|---|---|
| **Harness** | The app's agent system: sessions, tools, catalog, jobs, bearings. Owns product logic. | framework |
| **Engine** | The model runtime behind the `Engine` port that runs one turn (Claude Code CLI in v1). | provider, backend |
| **Session** | One chat with the agent: its blocks, state and outputs. Listed in the sidebar. | generation, project, thread |
| **Tab** | An open session above the chat. At most 8. | window |
| **Turn** | One run of the engine for one user message or one background result. | request |
| **Bearings** | The block the harness injects every turn from `session.json`: brief, brand kit, plan, notes, loaded tools. | memory, context file |
| **Block** | One typed element of the chat (text, thinking, tool call, questions, plan, job, output, research, note, error). | message (for non-text) |
| **Tool** | One action the agent can call, named `<prefix>_<verb>` where the prefix is the pack id up to its first hyphen (`image-design` → `image_`, `brand-kit` → `brand_`), with a manifest. | function, command |
| **Pack** | A folder of related tools plus one internal skill, with a tier (`free`, `paid`, `automation`). | plugin, module (module means a downloaded program) |
| **Skill** | A pack's internal specialised guidance, given to the agent when it first loads the pack. | prompt file |
| **Core tool** | A tool always listed to the agent (≤ 10). | default tool |
| **Catalog** | The in-memory index of every tool manifest and tombstone. | registry (that is the code list of packs) |
| **Loaded tool** | A non-core tool this session loaded with `tools_load`. | enabled tool |
| **Tombstone** | Record of a removed tool that points to its replacement. | |
| **Module** | A separately downloaded program (Chrome, ffmpeg, speech runtime) a tool may require. | dependency |
| **Job** | Long work in the global queue (render, still, audio, model call). | task |
| **Lane** | A queue partition with its own worker count: render, still, audio, model. | |
| **Auto-resume** | Starting a new turn when a job the agent waits on ends. | callback |
| **Output** | A named thing a session made (video, image, pdf, logo, audio, brand kit). | artifact, result |
| **Version** | One saved state of an output (v1, v2…). Rollback makes an older one current. | revision |
| **Element** | A library item (image, logo, font, voice, music, video) that can be @-mentioned. | asset (outside UI copy) |
| **Dictation** | Speaking into the prompt box; the words land as text at the caret (spec 060). | voice input, speech (voice means narration voices) |
| **Speech model** | A downloaded on-device model dictation runs (Parakeet, Whisper…), or a cloud one. | STT model |
| **Mention** | An `@name` picked in the prompt box; the element goes to the turn as a reference. | tag |
| **Brand kit** | Palette, fonts, logo, tone and voice that keep outputs consistent. Palette and fonts are enforced by verify. | style guide |
| **Verify pass** | Code checks then a contact sheet the agent reviews; at most 3 per output. | QA |
| **Queue sheet** | The bottom-bar sheet listing every job. | activity panel |
| **Needs you** | Session status: the agent waits for the user, or a job ended that nobody waited on. | blocked |
