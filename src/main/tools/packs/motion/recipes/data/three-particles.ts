import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'three-particles',
  title: 'GPU particle systems',
  group: 'web3d',
  useWhen:
    'Thousands of points: bursts, swarms, flow fields and dust as a deterministic function of time.',
  tags: ['particles', 'points', 'gpu', 'burst', 'flow field', 'dust', 'swarm', 'webgl'],
  libs: ['three'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/webgl-animation-skills',
    skill: 'particle-system',
    commit: 'e4430a8',
  },
  body: `Adapted from iart-ai/webgl-animation-skills particle-system (MIT); rewritten so every particle is a closed-form function of t, which is what a seeking renderer needs.

Libraries
libs ["three"] places libs/three.js (global window.THREE). Render with renderer.render in the timeline onUpdate; no requestAnimationFrame, preserveDrawingBuffer true, pixel ratio 1.

Why not simulate
A step-by-step simulation (position += velocity * dt) depends on every previous frame; seeking to 7.3 s gives a different picture each time. Instead, give each particle fixed random attributes and compute its state from t on the GPU.

Seeded attributes (CPU, once)
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  const rnd = mulberry32(42)
  const N = 20000
  const seed = new Float32Array(N * 3)
  const dir = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    seed.set([rnd(), rnd(), rnd()], i * 3)
    const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1)
    dir.set([Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))
  geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))

Vertex shader: position as a function of uTime
  attribute vec3 aSeed; attribute vec3 aDir;
  uniform float uTime; uniform float uBurst; uniform float uSize;
  varying float vLife;
  void main() {
    float life = clamp((uTime - uBurst) / (1.5 + aSeed.x), 0.0, 1.0);
    float speed = 2.0 + 4.0 * aSeed.y;
    vec3 p = aDir * speed * (1.0 - pow(1.0 - life, 3.0)) + vec3(0.0, -1.2 * life * life, 0.0);
    vLife = life;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (1.0 - life) * (300.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
Fragment shader: round soft dot
  precision highp float;
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.8, 0.3), vec3(0.9, 0.2, 0.1), vLife), (1.0 - vLife) * smoothstep(0.5, 0.2, d));
  }
Material: new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }). Add new THREE.Points(geo, material) to the scene, set frustumCulled = false.

Timeline
  const state = { t: 0 }
  function draw() { material.uniforms.uTime.value = state.t; renderer.render(scene, camera) }
  tl.to(state, { t: 8, duration: 8, ease: 'none', onUpdate: draw }, 0)
Several bursts: add an array uniform or a second Points object with its own uBurst start time.

Flow field and ambient dust
- For endless drift use position = base + amplitude * vec3(sin(uTime * f + aSeed.x * 6.28), cos(uTime * f * 0.7 + aSeed.y * 6.28), 0.0). It is periodic and smooth.
- Curl or noise fields: sample a hash-based noise in the shader with (base.xy * 0.5, uTime * 0.1).

Rules
- 5,000-50,000 points is fine; keep gl_PointSize under 64.
- Palette from the subject; additive blending on a dark ground, normal blending on a light ground.
- Frame check: t=0 empty or tidy start, mid burst full, end settled; seek twice to the same time and compare.`,
}
