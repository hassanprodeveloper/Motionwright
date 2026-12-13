import type { Recipe } from '@shared/motion-recipes'
import { recipe as adCreativeVariants } from './ad-creative-variants'
import { recipe as audiogram } from './audiogram'
import { recipe as captionAnimation } from './caption-animation'
import { recipe as countdown } from './countdown'
import { recipe as launchVideo } from './launch-video'
import { recipe as lowerThird } from './lower-third'
import { recipe as photoSlideshow } from './photo-slideshow'
import { recipe as presentationVideo } from './presentation-video'
import { recipe as productDemo } from './product-demo'
import { recipe as productLaunchStoryboard } from './product-launch-storyboard'
import { recipe as promoSale } from './promo-sale'
import { recipe as repoLaunch } from './repo-launch'
import { recipe as shortForm } from './short-form'
import { recipe as testimonial } from './testimonial'
import { recipe as textMessage } from './text-message'
import { recipe as wrapped } from './wrapped'
import { recipe as youtubeIntroOutro } from './youtube-intro-outro'

/** Social, ads, ecommerce and YouTube recipes (spec 061). Add one import per recipe file; keep sorted by id. */
export const SOCIAL_RECIPES: readonly Recipe[] = [
  adCreativeVariants,
  audiogram,
  captionAnimation,
  countdown,
  launchVideo,
  lowerThird,
  photoSlideshow,
  presentationVideo,
  productDemo,
  productLaunchStoryboard,
  promoSale,
  repoLaunch,
  shortForm,
  testimonial,
  textMessage,
  wrapped,
  youtubeIntroOutro,
]
