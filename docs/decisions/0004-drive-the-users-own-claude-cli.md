# 0004. Drive the user's own Claude CLI

Status: Accepted · Date: 2026-12-08 · Owner decision 2026-12-08: proceed (see terms check) · Amended by 0020 (engine port)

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

## Terms check (slice 0), 2026-12-08

Sources read: [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance) (no date shown), [Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview), [Consumer Terms](https://www.anthropic.com/legal/consumer-terms) (effective Oct 8, 2025).

What the text says:

- Third parties may not "offer Claude.ai login into their own applications, or ... route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users", nor "collect, store, or intermediate" credentials or session tokens. Products built on the Agent SDK "should use API key authentication".
- The same page says these limits "do not prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription", and that "Claude Code must be installed and run as published by Anthropic" (no modification).
- Running the CLI as a subprocess with `-p --output-format json` is documented as supported, but no page says whether a third-party app doing so on the user's own login is allowed.
- Consumer Terms section 3 forbids access "through automated or non-human means, whether through a bot, script, or otherwise" except by API key or where Anthropic explicitly permits it. Plan limits "assume ordinary, individual usage".
- Branding: the product must not be named or styled as Claude Code; saying it "runs Claude Code" in plain text is allowed.

Finding: **not clearly allowed, not clearly forbidden.** Our design (unmodified user-installed CLI, user signs in through Anthropic's own flow, we never touch credentials) matches the permitted pattern's letter, but a scripted wrapper that drives it on a subscription sits in a gray area with the Consumer Terms automation clause. Status stays "needs legal check". Options if it is ruled out: API-key mode (user supplies a Console key), or ask Anthropic for written approval. Decision owner: the project owner. Slice 3 is blocked until this is settled.

Design consequences already applied: `claude auth status` is used only for its logged-in flag; we discard every other field it returns.

**Owner decision (2026-12-08):** proceed with driving the user's own unmodified `claude` CLI, the same approach as the owner's Kine desktop app and other open-source apps (for example Orca). The gray area above is accepted by the owner. If Anthropic's terms change, supersede this ADR (API-key mode is the fallback). Slice 3 is unblocked.

Practices carried over from Kine's CLI spikes: parse the version with `^(\d+\.\d+\.\d+)`; probe `--help` for the flags we need; strip `ANTHROPIC_API_KEY` and `ANTHROPIC_AUTH_TOKEN` from the child environment so the user's subscription login is what runs; redact home paths and emails in logs.
