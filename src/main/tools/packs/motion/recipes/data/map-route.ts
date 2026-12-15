import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'data-map-route',
  title: 'Vector map with route and pins',
  group: 'data',
  useWhen:
    'An editorial map drawn in code: camera zoom, highlighted regions, a route that draws on, dropping pins.',
  tags: ['map', 'geojson', 'route', 'pins', 'geography', 'country', 'zoom', 'vox'],
  libs: ['d3'],
  source: {
    kind: 'iart',
    repo: 'iart-ai/map-animation-skills',
    skill: 'map-animation',
    commit: 'b612231',
  },
  body: `Adapted from iart-ai/map-animation-skills map-animation (MIT), vector-maps path only. Rewritten for HyperFrames. The Earth Studio and After Effects paths are out of scope here.

Libraries and data
- libs ["d3"] places libs/d3.js (global window.d3). Use d3.geoMercator (or d3.geoNaturalEarth1 for world maps), d3.geoPath, d3.geoInterpolate.
- No network. Ask the user for a GeoJSON file and place it in assets/ (for example assets/countries.geojson). Read it without fetch: inline it in index.html as <script id="geo" type="application/json">...</script> and parse with JSON.parse(document.getElementById('geo').textContent). If the user has none, draw a simplified shape the user approves, or use a stylised dot-grid.

Draw the base map once
  const geo = JSON.parse(document.getElementById('geo').textContent)
  const projection = d3.geoMercator().fitSize([1920, 1080], geo)
  const path = d3.geoPath(projection)
  const svg = document.getElementById('map')
  geo.features.forEach((f) => {
    svg.insertAdjacentHTML('beforeend', '<path class="land" data-name="' + f.properties.name + '" d="' + path(f) + '"/>')
  })
Land in a quiet neutral, borders thin (1-1.5 px), no gradients. Highlight regions by tweening fill to the one accent.

Camera zoom
Put all layers in one <g id="world">. Zoom by tweening its transform:
  const state = { k: 1, x: 0, y: 0 }
  function apply() { world.setAttribute('transform', 'translate(' + state.x + ',' + state.y + ') scale(' + state.k + ')') }
  tl.to(state, { k: 3.2, x: -1500, y: -600, duration: 2.5, ease: 'power3.inOut', onUpdate: apply }, 1)
Compute target x and y so the point of interest lands at the frame centre: x = 960 - k * px, y = 540 - k * py where [px, py] = projection([lon, lat]). Scale strokes and pin sizes by 1 / k (vector-effect: non-scaling-stroke on strokes).

Route draw
  const a = projection([lon1, lat1]), b = projection([lon2, lat2])
  const interp = d3.geoInterpolate([lon1, lat1], [lon2, lat2])
  const pts = d3.range(0, 1.0001, 0.02).map((t) => projection(interp(t)))
  route.setAttribute('d', d3.line().curve(d3.curveCatmullRom)(pts))
  prep(route) // set dasharray to its length like in the whiteboard recipe
  tl.to(route, { strokeDashoffset: 0, duration: 2, ease: 'power1.inOut' }, 3)
A moving dot follows via a proxy { f: 0 } and route.getPointAtLength(f * len).

Pins and labels
- Pin = circle plus a pulsing ring (scale 1 to 2.2 and opacity 1 to 0, repeat a fixed count such as 3, never repeat -1).
- Drop: tl.from(pin, { y: -40, opacity: 0, duration: 0.4, ease: 'bounce.out' }). Label slides in 0.2 s later, 1-3 words, at least 36 px.
- Keep labels inside the safe area; flip the side near edges.

Editorial stutter (optional)
- The signature look steps graphics at 12 fps. Use ease: 'steps(N)' with N = duration * 12 on the route draw and zoom for a hand-built feel, or keep it smooth for a clean look. Pick one for the whole video.

Pacing
- One geographic idea per beat (establish, zoom, route, destination). 3-5 s per beat; end on the destination with a held label 1.5 s.

Checklist
- All paths come from assets/ data; no remote tiles. Frame check at the zoom end and route end: pin and label visible and unclipped.`,
}
