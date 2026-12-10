# Glossary

Domain language for the app. It records what words mean, not how they are built. Use these terms in code, UI copy, docs and prompts. The "Avoid" lines list words that are easy to confuse with these.

Status: draft for review · Applies to: v1

## The product

**Motionwright**:
The name of the app. One word, capital M, lower-case w. A "wright" is a maker, as in playwright, so the name reads as "maker of motion". Use it in the UI, docs and marketing. Never "Motion Wright" or "MotionWright".
_Avoid_: motion-graphic-videos-app (the old working name)

## Creating things

**Generation**:
One chat that makes exactly one output. The user and the AI agree on what to make, the app builds it, and the user can ask for changes. The UI may call it a "session". A generation has a locked kind and destination, a conversation, and a list of versions. See ADR 0010.
_Avoid_: job, run, project, task

**Kind**:
What a generation makes: Video, Image (including a single poster), Slider (carousel) or PDF post. Chosen in the start dialog and locked for the life of the generation.
_Avoid_: type, format, mode

**Version**:
One saved state of a generation's output (v1, v2, ...), with its files, composition source and the settings used. Every build or edit that changes the output creates one. The newest is the **current version**.
_Avoid_: revision, draft, snapshot

**Roll back**:
Make an older version current and delete all newer versions (they go to the trash for the normal undo period).
_Avoid_: revert, undo, restore (restore is for the trash)

**Output**:
A file produced by a generation. Each version has its own output files.
_Avoid_: asset (reserved for files the user supplies), artifact

**Asset**:
A file the user supplies, such as a logo, a font, an image or a music file. Assets belong to a brand kit, a library or a single generation.
_Avoid_: output, resource, media

**Style**:
A named visual and motion approach that the AI follows, such as kinetic typography or paper collage. A style is a knowledge module (see Module), not a file the user edits.
_Avoid_: theme, template, skin

**Design Brief**:
Portable text describing a generation's look (colors, fonts, style, layout, pacing, audio choices) that the user can copy and use to start another generation, or attach to a collection. It is not a template system. See ADR 0014.
_Avoid_: template, preset, theme

## Chat

**Message Block**:
One typed element of the chat: text, form, choices, navigation button, research result, plan, progress, result, error or version note. Forms and buttons are drawn by the app, not written by the AI.
_Avoid_: widget, card, component

**App Tool**:
An action the app offers the agent: show a form, open a settings panel, update settings, write composition files, render, show a result, search the web. The agent can do nothing outside its app tools and its generation folder. See ADR 0011.
_Avoid_: plugin, command, function

**Research**:
Web search the agent does to help refine an idea. On by default, always visible in the chat with its sources, and can be turned off. See ADR 0012.
_Avoid_: browsing, scraping

## Gallery and organization

**Gallery**:
The single page that shows every generation's current version, including generations inside collections and one-offs. It is also the generation history: opening an item opens its Generation Detail. Users can preview, filter, rename, re-open, export and delete from it.
_Avoid_: history page, library (reserved for voices and music), feed

**Generation Detail**:
The page opened from a Gallery item. It shows a preview of the current version, the generation's settings, and a list of its previous versions, which can be previewed (not edited) or rolled back to. A **Continue in chat** button opens the generation's chat to modify it. Edits always apply to the current version, so to change an older version the user rolls back to it first.
_Avoid_: item page, history page, details drawer (the drawer inside the chat is a different, smaller view)

**Collection**:
A group of generations that share a brand kit and a destination preset, and can hold a design brief. Examples: a YouTube playlist, a Shorts series, a set of Reels. Its items also appear in the Gallery. The UI may label a collection by its kind (for example "Playlist" for YouTube), but the concept is one.
_Avoid_: playlist, folder, series, project

**One-off**:
A generation that belongs to no collection and uses no brand kit. Appears in the Gallery like any other.
_Avoid_: quick generation, standalone

## Brand

**Brand Kit**:
A reusable identity: colors, fonts, logo, style choice and a voice. A user can have many. It can be created by hand or with AI help. A collection or a generation can use one. If a generation has none, the agent asks for the basics in a short form.
_Avoid_: theme, brand profile, brand guide

## Audio

**Voice Library**:
The user's list of their own voices (added or recorded, see My voice) and narration recordings. The 70 sample voices are not in it; they come from the voice pack. Entries can be added, renamed and deleted. See ADR 0013 and 0021.
_Avoid_: voice bank, sound library

**Voice**:
The voice a video is spoken in: one of the sample voices or the user's own voice. A brand kit or a generation stores a voice and a speed. The UI says "choose a voice"; it only says "cloning" in the rights confirmation. The old preset voices no longer exist (ADR 0021).
_Avoid_: voiceover (the audio the voice produces), speaker, avatar, preset voice

**Voice Sample**:
One of the 70 short recordings of a voice (for example Zephyr) that come in the voice pack. It is playable, and the voice engine uses it as the reference to speak a script in that voice.
_Avoid_: preset, voice file

**Voice Pack**:
The downloadable zip of the 70 voice samples, fetched from a GitHub Release, imported from a file, or skipped. A module in Setup and Storage (ADR 0021).

**Voice Engine**:
The separately downloaded program (Chatterbox, ADR 0017 pattern) that speaks the script in the chosen voice. About 3.5 GB; runs on the CPU, so it is slow on older computers. Every output carries its inaudible watermark.
_Avoid_: speech runtime (that is the captions and Kokoro module), TTS

**My Voice (own voice)**:
A voice the user added from a wav, mp3 or m4a of 5 to 30 seconds, or recorded in the app, after confirming "I have the right to use this voice". Stored locally, never uploaded. It can be renamed and deleted, and chosen like a sample voice.
_Avoid_: custom voice, cloned voice (except in the rights confirmation)

**Take**:
One attempt by the voice engine at speaking one script line. Several takes are made per line and the one that passes the automatic checks (no cut-off, no repeated words, sensible length, no clipping) is kept.

**Narration Recording**:
A finished narration file the user uploads. It is used as-is as the voiceover for a generation and is never used to speak new text. (To speak new text in your own voice, add My voice instead.)
_Avoid_: uploaded voice, custom voice

**Voiceover**:
The narration audio in a video, produced from a script and a voice (sample or own), or taken from a narration recording.
_Avoid_: voice (the choice, not the audio), narration track

**Music Library**:
The user's list of music tracks: uploaded tracks and an optional downloaded pack of public-domain tracks. Locally generated music is always available. Entries can be added, renamed and deleted.
_Avoid_: soundtrack folder, audio library

**Music Track**:
A background audio file in a video: uploaded by the user, from the pack, or generated locally by the app.
_Avoid_: soundtrack, score, background voice

## Destinations

**Destination Preset**:
A set of constraints for where an output will be published: size, aspect ratio, length limits and safe areas. Chosen at the start of a generation and locked. Examples: YouTube video, Short, Reel, Instagram post, Instagram carousel, LinkedIn post, LinkedIn document (PDF), Ad.
_Avoid_: platform, format, size, aspect ratio

## Architecture

**Capability**:
A job the app needs done, defined by an interface the app owns: render a video, speak a script, transcribe audio, generate music, supply a style, check design quality, supply platform knowledge. The app depends on capabilities and never on a specific repo.
_Avoid_: feature, service, plugin

**Module**:
A replaceable implementation of a capability. Two kinds: a **tool module** (an executable or library, such as the renderer) and a **knowledge module** (skills and style packs handed to the AI). In v1 only maintainers add modules.
_Avoid_: plugin, extension, dependency, repo

**Adapter**:
The thin code that connects one module to the capability interface it fulfils. Swapping a module means writing a new adapter, not changing the app.
_Avoid_: wrapper, connector, driver

**Module Manifest**:
The declaration of a module: name, capability, pinned version, source, license, install steps per OS, size, whether it is required, and its health check.
_Avoid_: config, package file

**Health Check**:
An automatic test that a module, or the Claude CLI, is installed and working. Runs at every launch. A failure starts the repair flow.
_Avoid_: diagnostics, validation

**Diagnostics Report**:
The text behind Settings > "Copy diagnostics", made for bug reports: app and runtime versions, system facts, Health Check results, counts and the last error lines. Redacted by code; it never holds files, titles, prompts or chat text. Not the same thing as a Health Check.
_Avoid_: log, crash report

**Onboarding**:
The first-run flow that detects the machine, checks for Claude, downloads required and optional modules, and reports progress. It can resume after an interruption.
_Avoid_: setup wizard, installer

**Storage**:
The area of the app that shows what space each kind of data uses (outputs, version history, assets, caches, models) and lets the user clean it up, including clearing old versions for selected generations or for all. Everything the user can create can also be edited and deleted.
_Avoid_: disk manager, cache

**Voiceover job**:
A voiceover made in the background by the app (spec 047): one line at a time, one job at a time across the app, with live progress in the chat, the Activity page and the "N running" pill. Finished lines are kept, so a stopped or repeated job continues instead of starting over. When it ends the app gives the agent one follow-up message with the real sentence times.
_Avoid_: voice task, TTS request

## Deferred terms

These are named so they are not reused for something else. They are not in v1.

- **Template**: a saved, reusable recipe with named slots, and any shared template library. Deferred. A design brief is not a template.
- **Recording**: a video or audio file the user uploads to be edited by the AI. Planned for the next phase.
- **Several outputs per generation**: not in v1. See ADR 0010.
