import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'three-website-flyover',
  title: '3D website flyover (15 s)',
  group: 'web3d',
  useWhen:
    'Show a website as a tall 3D page: camera glides over a screenshot while text cards lift up from it.',
  tags: ['website', 'flyover', 'screenshot', 'camera', '3d', 'cards', 'landing page', 'showcase'],
  libs: ['three'],
  source: { kind: 'original' },
  body: `Original Motionwright recipe: a 15 s 3D flyover of a website. Uses Three.js (libs ["three"], global window.THREE) rendered from the paused GSAP timeline.

Inputs
- The user's full-page screenshot placed in assets/ (for example assets/site.png), tall (width 1440, height 3000-5000). Ask for one if missing; do not fetch pages.
- Three text cards (headline, key benefit, call to action) taken from the page: 3-6 words each.

Scene
- Page texture: const tex = new THREE.TextureLoader().load('assets/site.png'); set tex.colorSpace = THREE.SRGBColorSpace and tex.anisotropy = 8. The loader is asynchronous: start the render only after the load callback, then call draw (video_render waits for window.__ready if you set it true there).
- One tall PlaneGeometry(PW, PH) with PW = 10 and PH = PW * imageHeight / imageWidth, laid flat on y = 0, rotated -PI/2 on x so its top points to -z. MeshBasicMaterial map tex (no lighting changes to the colours).
- Ground: a large plane slightly below in a soft neutral so the page casts a shadow; light with one DirectionalLight and a shadow-receiving ground (renderer.shadowMap.enabled = true).
- Cards: three thin boxes or planes (title text drawn on a CanvasTexture with white card and dark text), each hinged on its bottom edge. Put the card geometry's origin at the bottom edge (geometry.translate(0, h / 2, 0)) and place it at the section position on the page. Initial rotation.x = 0 (lying flat, on the page); lifted rotation.x up to 1.19 rad (about 68 degrees). Cards cast shadows onto the page.

Camera
- PerspectiveCamera fov 40. Start low over the page top: position (0, 1.6, 2), looking down the page toward -z at a point 3 units ahead and 0.2 above. Everything is driven by a proxy p = { z, y, lookZ, lift1, lift2, lift3 } and a single draw():
  camera.position.set(0, p.y, p.z); camera.lookAt(0, 0, p.lookZ); card1.rotation.x = -p.lift1 * 1.19; ... renderer.render(scene, camera)
- renderer with preserveDrawingBuffer true, pixel ratio 1, size = target canvas; no requestAnimationFrame.

Stage timings (15 s)
- 0.0-2.0 hook: headline on the page at the top fills the lower frame, camera rises slightly (y 1.6 to 2.0), page title card one lifts to 68 degrees (back.out(1.2), 0.9 s) at 1.0 s.
- 2.0-5.0 glide: camera moves z from the top down the page at constant speed (ease power1.inOut), low y 1.2, looking ahead.
- 5.0-6.0 card two lifts at the middle section (starts at 5.2 s).
- 6.0-9.0 glide on to the third section.
- 9.0-10.0 card three lifts (starts at 9.2 s); pause camera 0.4 s.
- 10.0-13.0 the camera rises (y 1.2 to 7, tilt to look down) showing the whole page with the three raised cards.
- 13.0-15.0 camera returns along the page to the headline framing, cards fold back (0.6 s, power2.in), end on the headline held 1.5 s with the call to action text overlay.

Checks at each card lift
- At 1.9 s, 6.0 s and 10.0 s verify frames: the card is at about 68 degrees, readable, not clipped by the frame, with a visible shadow on the page; the text on it is legible at 1080p (card text at least 60 px equivalent).
- At 0.0 s and 14.9 s: page headline sharp, centred in the lower third, no black bars.
- At each glide midpoint: texture not blurry (anisotropy), no z-fighting between cards and page (offset cards 0.01 up).

Pitfalls
- Texture too large (over 8192 px) fails on some GPUs; downscale the tall screenshot to 2048 px wide before placing it.
- Do not link to the live website; the screenshot is the only source. Text overlays (logo, URL) as HTML clips above the canvas inside the safe area.
- Keep the camera path smooth: tween proxies with ease power1.inOut, never snap.`,
}
