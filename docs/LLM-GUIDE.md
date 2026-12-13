# Motionwright for LLMs

Facts for a language model that helps someone **use** Motionwright: answering questions, writing good prompts for the in-app agent, or troubleshooting. For changing the code, read `AGENTS.md` and `CLAUDE.md` instead. The human-oriented version of this page is `docs/USER-GUIDE.md`.

Rules for you:

- Use the exact UI labels below (they are quoted from the app). Do not invent menus, buttons or settings.
- Motionwright is in **early release**. Version 0.1.1 installers (macOS arm64 and x64 `.dmg`, Windows x64 `setup.exe`, all unsigned) are on the GitHub releases page (https://github.com/hassanprodeveloper/Motionwright/releases/latest) and the website (https://hassanprodeveloper.github.io/Motionwright/). Do not point people to app stores or other download sites.
- If something is listed under "Not built yet", say so plainly instead of guessing how it works.

## What it is

- Desktop app (Electron) for macOS (arm64, x64) and Windows x64. Linux unsupported. Windows and Apple Silicon not yet tested by the maintainers.
- The user chats with **one agent** (Claude, via the user's own signed-in **Claude Code CLI**, version 2.1.339 or newer). The agent uses tools to make videos, images, logos, audio and brand kits, rendered locally.
- No account, no Motionwright server, no telemetry, no API key for the main agent. Licence Apache-2.0.
- Install: download from the releases page or website. Unsigned builds: on macOS choose **Done** (not Move to Bin), then System Settings → Privacy & Security → **Open Anyway** (right-click → Open no longer works on macOS 15+; `xattr -dr com.apple.quarantine /Applications/Motionwright.app` also works); on Windows choose **More info**, then **Run anyway** if SmartScreen warns.
- Or run from source: Node.js 22+, pnpm; `pnpm install`, then `pnpm dev`.

## Screens

| Where             | What it does                                                                                                           | State       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------- |
| Welcome           | Claude Code check: Install, Update, Sign in, Re-check, Open Terminal; **Continue** when ready                          | built       |
| Home              | "What do you want to make?" composer, **Blank chat**, Recent chats                                                     | built       |
| Chat              | Transcript, composer, Pause/Continue, "Don't use memory in this chat"                                                  | built       |
| Setup             | Claude card, "Your machine", Tools (Install, Repair, Cancel), Voice pack; **Re-check all**, **Install required tools** | built       |
| Brand kits        | Kit and draft grid, **New brand kit**, kit detail, Edit in chat, Delete                                                | built       |
| Library           | Titled "Voices": sample voices, My voices, **Add voice**                                                               | voices only |
| Memory            | Remembered items, search, Edit, Delete, Delete all                                                                     | built       |
| Settings (dialog) | General, Voice, Claude, Storage and data, Tools, Diagnostics, About                                                    | built       |
| Gallery           | Everything made, newest first: search, filter by kind, collection or chat, rename, export, roll back, delete and undo  | built       |
| Collections       | New collection, rename, delete; opening one filters the Gallery                                                        | built       |
| Storage           | Disk use, trash (Restore, Delete now, Empty trash), Export all data                                                    | built       |
| Activity          | What the agent and the job queue did, newest first, per chat                                                           | built       |
| Bottom bar        | **Queue** (job queue sheet), tool health ("N tools need setup" opens Setup)                                            | built       |

Tabs: up to 8 open chats. Chat statuses: Working, Needs you, Done, Failed, Idle, Paused.

## Tool modules (Setup page)

Required: Browser engine (Chrome headless shell, about 105 to 130 MB), ffmpeg and ffprobe (about 20 to 30 MB each), Hyperframes (included). Optional: Speech runtime (108 MB, caption timing), Whisper small English (486 MB, captions), Voice pack (18 MB, 70 sample voices), Voice engine (about 3.5 GB, Chatterbox; needed to speak any voiceover; slow on older Intel Macs). Downloads are pinned by SHA-256.

## What the agent can make

Its tools, by pack (names are internal; users just ask in plain words):

- **Video**: write a composition (HTML, CSS, GSAP), render a 15 fps draft, render the final MP4, verify it (timing, size, brand, contact sheet), join segments of long videos. Targets: YouTube video 1920×1080, YouTube Short 1080×1920, Instagram Reel, Instagram story video, TikTok video, Video ad (landscape), Square video.
- **Images**: write, export PNG/JPG/PDF, verify. Targets: YouTube thumbnail 1280×720, Square ad, Landscape ad, Vertical ad, Instagram post, Instagram story, Instagram carousel, LinkedIn post, LinkedIn document (PDF); posters.
- **Logos**: 2 to 6 SVG concepts, refine, export SVG/PNG, verify.
- **Audio**: voiceover (sample or own voice, returns timings), captions (cues of at most two lines), music (calm, upbeat, dramatic, or a library track), use a recording, list voices.
- **Brand kits**: create, update, apply; suggest palettes (from a seed colour, colour-wheel rule or mood; checked for contrast and colour blindness), tint scales, suggest and use fonts; drafts save themselves.
- **Planning**: ask the user 1 to 4 questions, keep a brief, show a plan for approval, platform presets and metadata checks (YouTube guidance built in).
- **Research** (when Web research is on): web search through Claude, fetch public pages (robots.txt respected).
- **Memory**: save, read, forget facts about the user.
- **Jobs**: status, cancel.
- **App control**: navigate, list sessions, outputs, elements, storage, settings, modules, engine status. Changes that affect privacy and downloads ask the user first ("Do it" / "Cancel"). Login, install and update stay with the user.

Not available: slides decks as a separate format.

## Writing a good request for the agent

Help the user say:

1. **What and where**: "a 20-second Instagram Reel announcing our autumn menu". The destination sets size and duration.
2. **Content**: the message, key text, facts, call to action.
3. **Look**: a brand kit (mention it with `@`), colours, mood, references.
4. **Sound**: voiceover (which voice), captions, music mood.
5. **Constraints**: length, language, things to avoid.

Then: answer the agent's questions, approve or change its plan, review the draft render, ask for edits in chat. Each edit is a new version of the output; earlier versions stay in the preview's version list.

## Composer behaviour

- Enter sends; while the agent is busy the message is **queued** (shown with Remove). **Send now** interrupts; **Stop** ends the agent's turn.
- **+** attaches images. **@ Element** or typing `@` mentions a library element.
- **Web research** switch (same as Settings > General).
- **Mic** or ⌘E / Ctrl+E: voice dictation. Esc cancels dictation without interrupting the agent.
- Questions sheet: number keys 1 to 9 pick options; **Skip**; **Recommended** badge.

## Voice dictation

- Settings > Voice: **Dictation** switch (off by default) or **Set up**. Shortcut ⌘E (macOS) / Ctrl+E (Windows), fixed. Mode: Auto (tap or hold), Hold, Toggle.
- Local models (audio stays on the computer), downloaded on demand: Whisper Tiny (46 MB, smallest), Parakeet TDT v3 (740 MB, 25 European languages), Parakeet Unified EN (English, words appear as you speak), Parakeet TDT v2 (English), Whisper Large v3 Turbo (886 MB, about 100 languages, slow without GPU), SenseVoice (Chinese, Japanese, Korean), Nemotron 3.5 (27 languages).
- Cloud models (user's own API key, audio sent to that service): GPT Transcribe, GPT-4o mini Transcribe, GPT-4o Transcribe, OpenAI-compatible (Base URL, Model, API Key).
- Language (auto-detect by default; some models ignore it), input device with Test, Stop after silence (default 1 minute), Remove filler words (on), Vocabulary with "Heard as", AI cleanup (off; sends text, never audio, to Claude Haiku or Sonnet; correction phrase "scratch that"), Use GPU, Keep model loaded (15 minutes).
- Failure: "Couldn't transcribe. Recording kept." with Retry.

## Settings reference

- **General**: Web research (on), Turns at once (1 to 8, default 3), Memory (On / Read only / Off), Carry on after a break (on; resumes after app close, lost connection or usage limit, spending the user's Claude usage).
- **Claude**: engine status and actions.
- **Storage and data**: data folder path, Show in Finder.
- **Tools**: module health, Open Setup.
- **Diagnostics**: Copy diagnostics (versions, system, tool health, recent errors; no files, titles, prompts or chats).
- **About**: version, platform, voice watermark note, licences.

## Data and network

- Data folder: Electron `userData` for "Motionwright" (for example `~/Library/Application Support/Motionwright` on macOS). Inside: `settings.json`; `data/` (sessions and chats, outputs, jobs, kits, memory, attachments, trash, library, own-voices); `tools/` (downloaded modules).
- Deleting a chat or kit moves it to the trash; it can be restored.
- Network: Claude via the user's CLI; web research (search through Claude, pages fetched directly); downloads from GitHub, Google storage (browser), PyPI, Hugging Face, jsDelivr (fonts, GSAP); opt-in cloud dictation to OpenAI or a user-set compatible endpoint.

## Troubleshooting map

| Symptom                                                                     | Fix                                                                                                |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| "Claude Code is not installed" / "Update Claude Code" / "Sign in to Claude" | Press the button on Welcome or Settings > Claude, then Re-check; or run the shown terminal command |
| "N tools need setup"                                                        | Setup > Install required tools, or Repair on the row                                               |
| Mic shows "Voice dictation is disabled"                                     | Settings > Voice > Dictation on                                                                    |
| No microphone input on macOS                                                | System Settings > Privacy & Security > Microphone                                                  |
| Dictation slow                                                              | Smaller model (Whisper Tiny) or Use GPU                                                            |
| Voiceover not possible                                                      | Install Voice engine (and Voice pack for sample voices)                                            |
| Render or voiceover failed                                                  | Queue > Retry, or ask the agent to retry                                                           |
| Bug report                                                                  | Settings > Diagnostics > Copy diagnostics, then the GitHub bug template                            |
| Security issue                                                              | Private report via the repository's Security tab (`SECURITY.md`)                                   |
