# 0004. Drive the user's own Claude CLI

Status: Accepted · Date: 2026-12-08 · Needs legal check before launch

## Context

The app's AI is Claude, used through the user's existing Claude Code subscription. Users must not need an API key, and we must not run a paid AI service.

## Decision

The app launches the user's own installed `claude` command-line tool in non-interactive mode and reads its structured output. It works inside a dedicated working folder for each generation.

The app never reads, copies, stores or forwards the user's Claude credentials, and never calls Anthropic's API with the user's login. Sign-in stays entirely inside the Claude CLI.

Onboarding and every launch run a health check for three states, each with its own fix:

| State                                              | Action shown to the user               |
| -------------------------------------------------- | -------------------------------------- |
| CLI not installed                                  | Explain and guide the install          |
| CLI was installed but is gone or broken            | Detect it, explain, offer repair       |
| CLI present but not signed in or no active session | Open the CLI sign-in flow and re-check |

The skills and knowledge modules the AI needs are given to it through the working folder or the CLI's own plugin mechanism, not by modifying the user's global Claude settings without telling them.

## Consequences

- The user pays Anthropic directly. The app has no model cost.
- The app depends on the CLI's flags and output format. A thin adapter isolates this so a CLI change touches one place.
- Different Claude plans have different limits. Token efficiency (0001) matters, and the app should surface a clear message when a limit is hit.
- **Risk:** Anthropic's terms for third-party apps built on Claude Code may restrict this pattern. We must read the current terms and confirm before public release. If it is not allowed, this ADR must be superseded.
