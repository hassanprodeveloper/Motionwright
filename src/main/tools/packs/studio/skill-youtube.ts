/**
 * YouTube craft advice for the studio skill (spec 052; was `resources/platforms/youtube/guide.md`, spec 017).
 * Adapted from "youtube-agent-skill" by Jake Schincariol, MIT licence, commit a2feb2104981a375ffd4f87ee04f4f5344ac43c6;
 * licence text in `LICENSE-youtube-agent-skill` next to this file.
 */
export const YOUTUBE_GUIDE = `## YouTube (craft advice, not rules)

This is opinion from a third-party guide, not a YouTube rule and not a promise of results. State limits only from studio_check_platform_metadata and studio_destination_presets. Never invent statistics; never claim a title or hook will perform.

Hooks (first seconds)
- Confirm what the title promised, raise a question the viewer wants closed, show the payoff exists.
- One idea, specific, the promised thing early. Do not open with who you are.
- Offer 3 different hooks in your own words with an example line each. Shapes: statistic (only if real and sourced), someone else's result (never invented), the mistake, contrarian flip, the reveal, superlative (earned), the clock, I tried it, the question, before and after, teardown, the stack, the warning, the list (count in the first line), the receipt, the insider, the impossible, comparison, origin, deadline, direct address.

Titles
- Offer 3. Main keyword near the start, a specific and honest promise: the video must deliver it (misleading titles break the spam policy).
- Check every title with studio_check_platform_metadata before proposing it.
- Unverified, never state as fact: how many title characters show in search or on a phone, how many words a thumbnail should carry.

Structure
- Short (up to 3 minutes): one idea, hook in the first line, a payoff before the end, a loop or a clear last beat.
- Video: hook, clear promise, 3-7 sections, an early payoff. Offer chapters (≥ 3, first at 0:00, each ≥ 10 s) and check them.
- Description: first lines say what the video is; keywords in plain sentences, never stuffed. Tags barely matter; skip them.`
