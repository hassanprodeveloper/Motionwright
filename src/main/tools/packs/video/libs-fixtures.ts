import type { CompositionLib } from '@shared/motion-recipes'

/** 320x180, 1 s. Every frame is a pure function of the seek time `t`; `body` draws, `script` loads the library. */
const page = (
  lib: CompositionLib,
  body: string,
  script: string,
): string => `<!doctype html><html><head><meta charset="UTF-8"><style>html,body{margin:0;width:320px;height:180px;background:#111;overflow:hidden}#stage{position:absolute;inset:0}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="1" data-width="320" data-height="180">
<div id="stage" class="clip" data-start="0" data-duration="1" data-track-index="0">${body}</div></div>
<script src="libs/${lib}.js"></script>
<script>${script}
window.__timelines = window.__timelines || {}; window.__timelines["main"] = { duration: function(){ return 1 }, time: function(){ return 0 }, seek: function(){}, pause: function(){}, paused: function(){ return true } }
</script></body></html>`

/** A minimal Lottie: a 60x60 square sliding right over one second (30 fps, 30 frames). */
const LOTTIE = JSON.stringify({
  v: '5.7.0',
  fr: 30,
  ip: 0,
  op: 30,
  w: 320,
  h: 180,
  nm: 'slide',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'box',
      sr: 1,
      ip: 0,
      op: 30,
      st: 0,
      bm: 0,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        s: { a: 0, k: [100, 100, 100] },
        a: { a: 0, k: [0, 0, 0] },
        p: {
          a: 1,
          k: [
            { t: 0, s: [40, 90, 0], i: { x: [1], y: [1] }, o: { x: [0], y: [0] } },
            { t: 30, s: [280, 90, 0] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'rc', d: 1, s: { a: 0, k: [60, 60] }, p: { a: 0, k: [0, 0] }, r: { a: 0, k: 0 } },
            { ty: 'fl', c: { a: 0, k: [0.9, 0.3, 0.1, 1] }, o: { a: 0, k: 100 } },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
        },
      ],
    },
  ],
})

/** One fixture per library; each moves with time so two different times must differ (see libs.real.test.ts). */
export const LIB_FIXTURES: Record<CompositionLib, string> = {
  three: page(
    'three',
    '<canvas id="c" width="320" height="180"></canvas>',
    `var r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), preserveDrawingBuffer: true }); r.setSize(320, 180, false)
var s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 320 / 180, 0.1, 10); cam.position.z = 3
var m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshNormalMaterial()); s.add(m)
function draw(t) { m.rotation.y = t * 3; m.rotation.x = t * 2; r.render(s, cam) }
window.addEventListener('hf-seek', function (e) { draw(e.detail.time) }); draw(0)`,
  ),
  lottie: page(
    'lottie',
    '<div id="anim" style="width:320px;height:180px"></div>',
    `lottie.loadAnimation({ container: document.getElementById('anim'), renderer: 'svg', loop: false, autoplay: false, animationData: ${LOTTIE} })`,
  ),
  d3: page(
    'd3',
    '<svg id="svg" width="320" height="180"></svg>',
    `var x = d3.scaleLinear().domain([0, 1]).range([0, 280])
var bar = d3.select('#svg').append('rect').attr('y', 60).attr('height', 60).attr('fill', '#e5541a')
function draw(t) { bar.attr('width', 20 + x(Math.min(1, Math.max(0, t)))) }
window.addEventListener('hf-seek', function (e) { draw(e.detail.time) }); draw(0)`,
  ),
  animejs: page(
    'animejs',
    '<div id="box" style="position:absolute;top:60px;left:0;width:60px;height:60px;background:#e5541a"></div>',
    `anime({ targets: '#box', translateX: [0, 250], duration: 1000, easing: 'linear' })`,
  ),
}
