import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'three-scene',
  title: 'Three.js 3D scene (frame-exact)',
  group: 'web3d',
  useWhen:
    '3D objects, product turntables or camera moves rendered with WebGL, driven by the timeline.',
  tags: ['three.js', '3d', 'webgl', 'camera', 'scene', 'turntable', 'product', 'mesh'],
  libs: ['three'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/webgl-animation-skills',
    skill: 'threejs-animation',
    commit: 'e4430a8',
  },
  body: `Adapted from iart-ai/webgl-animation-skills threejs-animation (MIT); the render loop is replaced by timeline-driven rendering for HyperFrames.

Libraries
- libs ["three"] places libs/three.js (classic build, global window.THREE). Load with <script src="libs/three.js"></script>. No modules, no import maps, no loaders from a CDN. Models and textures only from assets/ (GLTF loaders are not in the classic build; build shapes from geometry, or use TextureLoader on files in assets/).
- The HyperFrames three adapter exposes window.__hfThreeTime (the current seek time in seconds). You do not need it when you drive everything from the timeline.

The one rule: no render loop
Never use requestAnimationFrame, THREE.Clock, mixer.update(dt) or any dt accumulation. Set every object transform from a proxy tweened on the paused GSAP timeline and call renderer.render in onUpdate.

  const W = 1920, H = 1080
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(W, H)
  document.getElementById('stage').appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#e9e4da')
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 100)
  scene.add(new THREE.HemisphereLight('#ffffff', '#887766', 0.9))
  const sun = new THREE.DirectionalLight('#ffffff', 1.4)
  sun.position.set(4, 6, 5)
  scene.add(sun)
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: '#e4572e', roughness: 0.4 }))
  scene.add(box)

  const p = { spin: 0, camZ: 9, camY: 1 }
  function draw() {
    box.rotation.y = p.spin
    box.rotation.x = 0.3
    camera.position.set(0, p.camY, p.camZ)
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
  }
  tl.to(p, { spin: Math.PI * 2, duration: 8, ease: 'none', onUpdate: draw }, 0)
  tl.to(p, { camZ: 6, camY: 0.4, duration: 4, ease: 'power2.inOut', onUpdate: draw }, 2)
  draw()

preserveDrawingBuffer: true is required or the capture can be blank. Each tween that touches the proxy calls draw in its onUpdate; tweens may overlap. Time-based wobble: use a proxy { time: 0 } tweened 0 to duration with ease none and compute sin(time * k) in draw.

Camera
- Move the camera with a proxy (position, lookAt target, fov). Ease power2.inOut for dollies, none for steady drifts. Update the projection when changing fov: camera.fov = p.fov; camera.updateProjectionMatrix().
- Dolly in 10-20 percent over a hold keeps still scenes alive.

Look
- Soft studio light: hemisphere plus one directional; MeshStandardMaterial with roughness 0.3-0.6; a plain ground colour from the subject. Avoid the default dark void with neon rim lights.
- Shadows cost render time; enable renderer.shadowMap.enabled only for hero objects.
- Label text as HTML clips on top of the canvas; project 3D points with vector.project(camera) for placement.

Memory and speed
- Reuse geometries and materials. Instance many repeats with THREE.InstancedMesh and set matrices in draw.
- Render size equal to the canvas size (W x H), pixel ratio 1.

Checks
- Frames at 0, mid and end show the object fully inside the frame and lit; seeking backwards gives the same picture.
- No fetch, no network textures, no random without a seed.`,
}
