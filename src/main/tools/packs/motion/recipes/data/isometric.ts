import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'data-isometric',
  title: 'Isometric 2.5D scene',
  group: 'explainer',
  useWhen:
    'Isometric blocks, rooms, servers or cities that build up, with a slow orthographic camera drift.',
  tags: [
    'isometric',
    '2.5d',
    'orthographic',
    'three',
    'blocks',
    'diagram',
    'scene',
    'camera drift',
  ],
  libs: ['three'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/explainer-video-skills',
    skill: 'isometric-animation',
    commit: '9daaea4',
  },
  body: `Adapted from iart-ai/explainer-video-skills isometric-animation (MIT); the Three.js orthographic path is rewritten for HyperFrames.

Libraries
- libs ["three"] places libs/three.js as a classic script (global window.THREE). Add <script src="libs/three.js"></script> before your code.

Projection first
True isometric: camera looks at the origin from direction (1, 1, 1) with an orthographic camera. Axes then appear 120 degrees apart, equal foreshortening.
  const W = 1920, H = 1080
  const aspect = W / H, size = 6
  const camera = new THREE.OrthographicCamera(-size * aspect, size * aspect, size, -size, 0.1, 100)
  camera.position.set(10, 10, 10)
  camera.lookAt(0, 0, 0)
For a softer 2.5D look, keep the direction but use position (10, 8, 10).

Renderer (frame-exact)
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(W, H)
  document.getElementById('stage').appendChild(renderer.domElement)
No requestAnimationFrame, no THREE.Clock. Render only from the timeline (below). The HyperFrames three adapter exposes window.__hfThreeTime so you may read the seek time if needed.

Building the scene
- Blocks: new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), new THREE.MeshStandardMaterial({ color })). Use a flat or toon-like palette: 3-5 colours plus a darker side shade (lighting does it).
- Lights: one DirectionalLight from the top-left (position 5, 10, 3) plus HemisphereLight at 0.6; no shadows needed for a clean look.
- Floor: a large thin box or a GridHelper with low-contrast colour.
- Group by meaning (a server rack = group), so one tween moves a whole item.

Motion
- Build-up: each block starts at y = -2 and scale 0, then tweens to place (back.out(1.4), 0.5 s), stagger 0.08. Order by distance from the origin so it grows outward.
- Hover and float: use position.y offset from a sine of the timeline time, not from a clock: set it inside the proxy update.
- Camera drift: tween a proxy { a: 0 } from 0 to 0.15 rad over the whole duration, ease none, and orbit the camera: position.x = 10 * cos(a + pi/4) style around Y, then lookAt(0, 0, 0). Keep drift small so it stays isometric.

One render function
  const state = { drift: 0 }
  function draw() {
    camera.position.set(14 * Math.sin(Math.PI / 4 + state.drift), 10, 14 * Math.cos(Math.PI / 4 + state.drift))
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
  }
  tl.to(state, { drift: 0.2, duration: 10, ease: 'none', onUpdate: draw }, 0)
  tl.eventCallback('onUpdate', draw)
  draw()
Tweens of mesh.position and mesh.scale then re-render because the timeline's onUpdate fires for every seek.

Labels
- Put text in HTML above the canvas (clip elements), placed by projecting: v = position.clone().project(camera); x = (v.x * 0.5 + 0.5) * W; y = (-v.y * 0.5 + 0.5) * H.

Checklist
- Nothing outside the frustum; scene centred. Hold the finished scene 1.5 s.
- No external textures or models over the network; only files in assets/.`,
}
