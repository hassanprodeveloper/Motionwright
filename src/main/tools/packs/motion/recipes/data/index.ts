import type { Recipe } from '@shared/motion-recipes'
import { recipe as canvasJavascriptAnimation } from './canvas-javascript-animation'
import { recipe as canvasMotionBackground } from './canvas-motion-background'
import { recipe as animatedInfographic } from './animated-infographic'
import { recipe as chartAnimation } from './chart-animation'
import { recipe as diagramReveal } from './diagram-reveal'
import { recipe as explainer } from './explainer'
import { recipe as isometric } from './isometric'
import { recipe as logoAnimation } from './logo-animation'
import { recipe as lottiePlayback } from './lottie-playback'
import { recipe as mapRoute } from './map-route'
import { recipe as threeParticles } from './three-particles'
import { recipe as threeScene } from './three-scene'
import { recipe as threeShader } from './three-shader'
import { recipe as threeWebsiteFlyover } from './three-website-flyover'
import { recipe as typeKinetic } from './type-kinetic'
import { recipe as webAsciiAnimation } from './web-ascii-animation'
import { recipe as whiteboard } from './whiteboard'

/** Explainer, data, typography, logo, 3D and web recipes (spec 061). Add one import per recipe file; keep sorted by id. */
export const DATA_RECIPES: readonly Recipe[] = [
  canvasJavascriptAnimation,
  canvasMotionBackground,
  animatedInfographic,
  chartAnimation,
  diagramReveal,
  explainer,
  isometric,
  logoAnimation,
  lottiePlayback,
  mapRoute,
  threeParticles,
  threeScene,
  threeShader,
  threeWebsiteFlyover,
  typeKinetic,
  webAsciiAnimation,
  whiteboard,
]
