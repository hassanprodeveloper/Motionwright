# Glossary

Domain language for the app. It records what words mean, not how they are built. Use these terms in code, UI copy, docs and prompts. The "Avoid" lines list words that are easy to confuse with these.

Status: draft for review · Applies to: v1

## The product

**Motionwright**:
The name of the app. One word, capital M, lower-case w. A "wright" is a maker, as in playwright, so the name reads as "maker of motion". Use it in the UI, docs and marketing. Never "Motion Wright" or "MotionWright".
_Avoid_: motion-graphic-videos-app (the working name, kept only for the repository and package until they are renamed)

## Creating things

**Generation**:
One chat-driven build. The user and the AI agree on what to make, the app builds it, and the result is kept. A generation has a conversation and one or more output files.
_Avoid_: job, run, project, task

**Output**:
A file produced by a generation. Types in v1: Video, Image (including a single poster), Slider (carousel), PDF post.
_Avoid_: asset (reserved for files the user supplies), artifact

**Asset**:
A file the user supplies, such as a logo, a font, an image or a music file. Assets belong to a brand kit or to a single generation.
_Avoid_: output, resource, media

**Style**:
A named visual and motion approach that the AI follows, such as kinetic typography or paper collage. A style is a knowledge module (see Module), not a file the user edits.
_Avoid_: theme, template, skin

## Gallery and organization

**Gallery**:
The single page that shows every output the user has generated, including outputs inside collections and one-off outputs with no brand kit or collection. It is also the generation history. Users can preview, filter, rename, re-open, export and delete from it.
_Avoid_: history page, library, feed

**Collection**:
A group of generations that share a brand kit and a destination preset, such as a YouTube playlist, a Shorts series or a set of Reels. Its outputs also appear in the Gallery. The UI may label a collection by its kind (for example "Playlist" for YouTube), but the concept is one.
_Avoid_: playlist, folder, series, project

**One-off**:
A generation that belongs to no collection and uses no brand kit. Appears in the Gallery like any other.
_Avoid_: quick generation, standalone

## Brand

**Brand Kit**:
A reusable identity: colors, fonts, logo, style choice and a preset voice. A user can have many. It can be created by hand or with AI help. A collection or a generation can use one.
_Avoid_: theme, brand profile, brand guide

**Voice**:
A preset narration voice chosen from the built-in catalog. A brand kit stores one voice and its speed, and every video made with that kit uses it. Voice cloning is not part of v1.
_Avoid_: voiceover (the audio the voice produces), speaker, avatar

**Voiceover**:
The narration audio produced from a script and a voice.
_Avoid_: voice (the choice, not the audio), narration track

**Music Track**:
A background audio file in a video: either uploaded by the user or generated locally by the app.
_Avoid_: soundtrack, score, background voice

## Destinations

**Destination Preset**:
A set of constraints for where an output will be published: size, aspect ratio, length limits and safe areas. Examples: YouTube video, Short, Reel, Instagram post, LinkedIn post, Ad.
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

**Onboarding**:
The first-run flow that detects the machine, checks for Claude, downloads required and optional modules, and reports progress. It can resume after an interruption.
_Avoid_: setup wizard, installer

**Storage**:
The area of the app that shows what space each kind of data uses (outputs, caches, models, assets) and lets the user clean it up. Everything the user can create can also be edited and deleted.
_Avoid_: disk manager, cache

## Deferred terms

These are named so they are not reused for something else. They are not in v1.

- **Template**: a saved, reusable recipe for a type of video. Deferred.
- **Voice Cloning**: producing a voice from the user's own recording. Deferred.
- **Recording**: a video or audio file the user uploads to be edited by the AI. Planned for the next phase.
