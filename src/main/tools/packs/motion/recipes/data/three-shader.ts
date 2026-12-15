import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'three-shader',
  title: 'Fragment shader visuals',
  group: 'web3d',
  useWhen:
    'Procedural GLSL visuals: noise fields, liquid gradients, ripples, glitches and image transitions.',
  tags: ['shader', 'glsl', 'fragment', 'noise', 'gradient', 'uniform', 'webgl', 'procedural'],
  libs: ['three'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/webgl-animation-skills',
    skill: 'shader-glsl',
    commit: 'e4430a8',
  },
  body: `Adapted from iart-ai/webgl-animation-skills shader-glsl (MIT); wired to the HyperFrames timeline.

Setup with a full-screen quad
libs ["three"] places libs/three.js (global window.THREE). A fragment shader is a function from pixel to colour, with time as a uniform. The uniform is written from the paused GSAP timeline, never from a clock.

  const W = 1920, H = 1080
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(W, H)
  document.getElementById('stage').appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FRAG,
  })
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material))
  const state = { t: 0 }
  function draw() { material.uniforms.uTime.value = state.t; renderer.render(scene, camera) }
  tl.to(state, { t: 12, duration: 12, ease: 'none', onUpdate: draw }, 0)
  draw()

Fragment shader (FRAG), liquid gradient
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  void main() {
    vec2 uv = vUv * vec2(uRes.x / uRes.y, 1.0);
    float n = noise(uv * 2.0 + vec2(uTime * 0.15, 0.0));
    n += 0.5 * noise(uv * 4.0 - uTime * 0.1);
    vec3 a = vec3(0.98, 0.45, 0.30), b = vec3(0.95, 0.80, 0.45);
    gl_FragColor = vec4(mix(a, b, smoothstep(0.2, 1.1, n)), 1.0);
  }
Write FRAG in the page as a JS string (join lines with a plus or an array join). Keep it as a constant defined before the material.

Building blocks
- Noise: value noise as above, fbm = sum of octaves at half amplitude and double frequency (3-5 octaves).
- Shapes: sdCircle = length(p) - r; smoothstep(0.0, 0.01, d) for crisp edges.
- Ripple: sin(length(p - c) * 40.0 - uTime * 4.0) * exp(-length(p - c) * 3.0).
- Image transition: two textures (TextureLoader from files in assets/) mixed with a progress uniform uProgress tweened 0 to 1 by GSAP, mask by noise threshold: step(n, uProgress).
- Colour: keep 2-3 hues from the subject or brand; do the palette in the shader as mixes.

Timeline control
- Any other uniform (uProgress, uIntensity, uColor) is just another proxy property. Tween it with eases like any other value; call draw in onUpdate.
- Loop-friendly: use sin(uTime * 6.2831 / LOOP) so the start frame equals the end.

Rules
- Deterministic only: hash from coordinates and seeds, never Math.random in JS for the uniforms.
- precision highp float; avoid dynamic loops with large counts (fixed 4-6 octaves). Keep one full-screen pass.
- If the shader compiles with errors the canvas goes black: check renderer.debug / console in the verify frame; start from the sample and change one thing at a time.
- Text and logos go over the canvas as HTML clips; check contrast against the brightest area of the shader.`,
}
