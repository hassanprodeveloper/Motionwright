import { VIDEO_TARGETS } from '@shared/design-targets'

const pct = (n: number): string => `${Math.round(n * 100)}%`
const targets = Object.values(VIDEO_TARGETS)
  .map(
    (t) =>
      `- ${t.id}: ${t.canvas.width}x${t.canvas.height}, ${t.fps} fps, max ${t.maxSeconds} s, safe area top ${pct(t.safe.top)} bottom ${pct(t.safe.bottom)} sides ${pct(t.safe.left)}`,
  )
  .join('\n')

/** Internal guidance returned with the pack's first tool load (ADR 0021). */
export const VIDEO_SKILL = `Motion-graphics video with HyperFrames (HTML + CSS + GSAP rendered to MP4).

Workflow
0. Find a recipe first: motion_recipes_find, then motion_recipe_read the best match (craft-timing-easing applies to every video).
1. Agree the idea, length, target and script before building (studio tools for questions and the plan).
2. video_write the composition into one work folder (name like launch-video). Edits: send only changed files, each complete.
3. video_render_draft, end your turn; you resume when it finishes.
4. video_verify the draft. Fix every error and re-render; at most 3 verify passes, then show the user what is left.
5. Ask the user to review. After an explicit approval, video_render_final with the same outputId.

Targets
${targets}
Keep all text, captions and logos inside the safe area. The platform's own buttons cover the rest.

Composition contract (the renderer refuses anything else)
- index.html root: <div id="root" data-composition-id="main" data-start="0" data-duration="SECONDS" data-width="W" data-height="H">.
- html, body exactly W x H, margin 0, overflow hidden, solid background (the only exception is a transparent render: see Transparent output).
- Every timed element: class="clip" data-start data-duration data-track-index. Clips must end inside the root duration.
- One paused GSAP timeline: const tl = gsap.timeline({ paused: true }); ...; window.__timelines["main"] = tl; tl.seek(0).
- GSAP only from https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js. No other remote files. Images only from files placed in the work folder (assets/).
- Libraries: video_write libs places pinned scripts; load them with <script src="libs/three.js"></script> before your own script. Globals: three -> window.THREE (r187; seek time in window.__hfThreeTime, render the scene as a pure function of it), lottie -> window.lottie (lottie-web 5; load the animation with autoplay false, it is seeked for you), d3 -> window.d3 (v7; draw only, animate with GSAP), animejs -> window.anime (anime.js 3.2; create animations with default autoplay, the renderer pauses and seeks them). A canvas or WebGL frame must depend only on the seek time, never on Date.now, performance.now or Math.random without a seed. libs/ files are placed, never write them yourself; no CDN URL for them. Brand fonts via @font-face from placed font files, else system fonts.

Timing (motion design)
- Hook in the first 1-2 s: the key promise or a bold visual, never a slow logo reveal.
- Text must stay on screen long enough to read: about 3 words per second plus 1 s, never under 1.5 s.
- One idea per scene; 3-6 s per scene for explainers, 1-2 s cuts for energetic promos.
- Entrances 0.3-0.6 s with ease "power3.out" or "expo.out"; exits faster (0.2-0.4 s, "power2.in"). Stagger lists by 0.05-0.12 s.
- Overlap scene transitions by 0.2-0.4 s so nothing pops to an empty frame. Avoid linear easing except for continuous motion.
- End with the call to action or logo held at least 2 s.
- With a voiceover, time scenes to the sentence times the audio tool returns and set data-duration to the soundtrack length.

Design
- One focal point per frame, large type (headline at least 6% of the canvas height), one accent colour, at most two font families, generous margins.
- Contrast: text 4.5:1 against what is behind it (3:1 for very large text). Add a scrim over photos.
- No emoji as icons, no purple-to-blue default gradients, no lorem ipsum. Never copy another creator's design, text or footage.
- With a brand kit applied: only its palette colours (black and white allowed) and its heading/body fonts. Verify fails anything else.

Transparent output (lower thirds, overlays, stingers)
- alpha: true on video_render_draft / video_render_final gives WebM with alpha (alphaFormat "prores" gives a ProRes 4444 .mov for editors, not previewable in the app). Use the same setting for draft and final.
- Only then leave html, body and the root without a background: the transparent area must be genuinely empty (no full-frame scrims or gradients). video_verify fails a transparent render whose page has a background.

Long videos (longer than the target's max, up to 30 min): build in segments
1. Voiceover first: audio_voiceover for the whole script (it is made in parts, so length is fine); end your turn and read the sentence times it returns.
2. Plan one segment per scene group from those times; each segment stays within the target's max seconds and starts where the previous one ended. Add one plan step per segment (studio_update_plan) so you can carry on after a break.
3. video_write each segment with segment 1, 2, 3 ... (own folder work/video/<name>/segments/<n>; same name, same target), then video_render_draft (or final) once per segment with that segment; segments render at the same time as far as the queue allows.
4. video_verify every segment render and fix it before moving on.
5. video_join with the segment count, the voiceover as audio and stage final: one video with one voiceover track over the whole length. A missing segment render is named in the error; render it and join again.
6. video_verify the joined video, then show the user.

B-roll over footage (the user's talking-head recording)
motion_recipe_read overlay-talking-head-broll, then video_transcribe the upload (end your turn, read the lines with seconds), video_write graphics as long as the footage and video_render_final them, then video_broll with source, overlay and placements. The original sound is kept.

Batch (one template, many videos)
Write ONE template whose index.html has <script src="row.js"></script> before your own script and reads window.__ROW (row.headline ...). video_batch with rows or csv (max 50), draft first: all videos are versions of ONE output; failed rows are listed by label, finished rows are skipped on a re-run.

Errors
- A refused write names the bad path: fix it and resend. A failed render returns the renderer's message: fix the files, render again. Do not explain technical errors to the user.`
