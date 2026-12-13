import type { Recipe } from '@shared/motion-recipes'
import { recipe as artDirection } from './art-direction'
import { recipe as beatSync } from './beat-sync'
import { recipe as brandMotion } from './brand-motion'
import { recipe as colorMotion } from './color-motion'
import { recipe as creativeBrief } from './creative-brief'
import { recipe as deliverySpecs } from './delivery-specs'
import { recipe as glassUi } from './glass-ui'
import { recipe as performance } from './performance'
import { recipe as shotComposition } from './shot-composition'
import { recipe as svgMotion } from './svg-motion'
import { recipe as timing } from './timing'
import { recipe as uiMorph } from './ui-morph'

/** Craft and brand recipes (spec 061). Add one import per recipe file; keep the list sorted by id. */
export const CRAFT_RECIPES: readonly Recipe[] = [
  artDirection,
  beatSync,
  brandMotion,
  colorMotion,
  creativeBrief,
  deliverySpecs,
  glassUi,
  performance,
  shotComposition,
  svgMotion,
  timing,
  uiMorph,
]
