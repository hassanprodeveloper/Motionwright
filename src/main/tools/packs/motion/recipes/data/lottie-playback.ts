import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'lottie-playback',
  title: 'Play a Lottie animation',
  group: 'web3d',
  useWhen:
    'The user supplies a Lottie JSON (icon, illustration, loader) to place and time inside a video.',
  tags: [
    'lottie',
    'json',
    'bodymovin',
    'after effects',
    'icon',
    'illustration',
    'vector animation',
  ],
  libs: ['lottie'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/web-animation-skills',
    skill: 'lottie-animation',
    commit: '4aeef54',
  },
  body: `Adapted from iart-ai/web-animation-skills lottie-animation (MIT); simplified to the case a HyperFrames video needs: a user-supplied Lottie JSON that the renderer seeks.

Libraries
- libs ["lottie"] places libs/lottie.js (lottie-web, global window.lottie). Add <script src="libs/lottie.js"></script>. No dotLottie runtime and no web workers.
- The HyperFrames lottie adapter finds animations created with lottie.loadAnimation and seeks them to the timeline time. So: do not play them yourself.

Data without a network
- The user's file is in assets/ (for example assets/spark.json). Never fetch it and never use path:. Inline it in the page and read it from the DOM:
    <script id="spark-data" type="application/json">PASTE THE JSON HERE</script>
  Write the JSON into index.html with video_write (the file content is the animation). For large files (over about 1 MB) ask the user for a simpler or optimised file.
- Then:
    const data = JSON.parse(document.getElementById('spark-data').textContent)
    const anim = lottie.loadAnimation({
      container: document.getElementById('spark'),
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData: data,
    })

Timing with the timeline
- The adapter maps composition time to animation frames from the start of the clip that contains the container. Put the container inside a clip: <div class="clip" data-start="2" data-duration="3" data-track-index="1"><div id="spark"></div></div>.
- Match the clip duration to the animation: seconds = (outPoint - inPoint) / frameRate (data.op, data.ip, data.fr). If the clip is longer, hold the last frame (loop false) or set the clip to the animation length.
- Entrance and exit of the container are ordinary GSAP tweens on its wrapper (opacity, scale), independent of the animation.
- To loop a short loader, repeat the clip as several clips with different data-start values, or keep loop: true only if the adapter documentation for your version says it seeks looping animations; prefer separate clips.

Size and position
- The animation's own width and height (data.w, data.h) set its aspect. Style the container with fixed width and height at that aspect (for example 600 x 600) and place it with absolute position and left/top. Use preserveAspectRatio through rendererSettings: { preserveAspectRatio: 'xMidYMid meet' }.
- Keep it inside the safe area; leave margins of at least 5 percent.

Colours
- To match the brand without editing the JSON, wrap the container with CSS that targets the svg paths (for example #spark svg path { fill: var(--brand) } affects every path, so only use it for single-colour icons), or ask the user for a recoloured file.

Pitfalls
- Expressions in After Effects exports are limited in the svg player; if a render looks wrong ask for an export without expressions.
- Image assets inside the JSON must be embedded base64 (assets with e: 1) because external files will not load.
- Check frames at 0 s, mid and the last second of the clip: the first frame is the animation's start pose and the last frame is held, never blank.`,
}
