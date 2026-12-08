# 0002. Local-first data

Status: Accepted · Date: 2026-12-08 · Amended by 0012 (web research)

## Context

Creators will store brand assets, scripts and finished work in the app. They should not need an account, and their files should not depend on a service we run.

## Decision

All user data lives on the user's machine: brand kits, collections, assets, generated outputs, history, caches and downloaded models. The app has no accounts and no server of its own.

The one thing that leaves the machine is prompts and context sent to Anthropic through the user's own Claude Code (see 0004). The app says this plainly in onboarding and in the docs. We do not claim that "nothing leaves your computer".

Optional outside services (for example posting tools or cloud AI models) are out of scope for v1. If added later they are opt-in, use the user's own key, and are labelled as leaving the machine.

## Consequences

- No sign-up, no hosting costs, and the app works offline for every step except the model steps.
- Backup and moving to a new computer are the user's responsibility. The app should offer an export of the whole data folder.
- No telemetry by default. Any usage reporting would be opt-in and described before it is enabled.
- Privacy statements in the UI and docs must match this ADR exactly.
